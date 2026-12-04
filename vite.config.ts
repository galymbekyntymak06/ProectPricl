import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {execFileSync, spawn, type ChildProcess} from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

/**
 * Добавляет строгий Content-Security-Policy в HTML:
 * в production запрещает любые внешние запросы передачи данных и инлайновые скрипты,
 * а в dev-режиме сохраняет совместимость с модулями Vite.
 */
function strictCspMetaPlugin(): Plugin {
  return {
    name: 'strict-csp-meta',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const isDev = Boolean(ctx.server);
        const scriptSrc = isDev ? "'self' 'unsafe-inline'" : "'self'";
        // Единственный внешний адрес — k-анонимная проверка утечек паролей (только по согласию пользователя)
        const pwnedApi = 'https://api.pwnedpasswords.com';
        const connectSrc = isDev ? `'self' ws: wss: ${pwnedApi}` : `'self' ${pwnedApi}`;
        const cspContent = [
          "default-src 'self'",
          `script-src ${scriptSrc}`,
          "style-src 'self' 'unsafe-inline'",
          "font-src 'self' data:",
          "img-src 'self' data: blob:",
          `connect-src ${connectSrc}`,
          "worker-src 'self' blob:",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ');

        const metaTag = `    <meta http-equiv="Content-Security-Policy" content="${cspContent}" />\n`;
        return html.replace('<head>\n', `<head>\n${metaTag}`);
      },
    },
  };
}

function isPortReachable(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({host, port});
    const finish = (reachable: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(350);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

/**
 * Автоматически запускает локальный FastAPI-бэкенд (127.0.0.1:8001) в dev-режиме,
 * если развёрнуто виртуальное окружение backend/.venv и порт ещё не занят.
 */
function autoStartCloudBackendPlugin(): Plugin {
  let backendProcess: ChildProcess | null = null;

  return {
    name: 'auto-start-cloud-backend',
    apply: 'serve',
    configureServer(server) {
      if (process.env.VITEST || process.env.BACKEND_URL) {
        return;
      }

      const backendDir = path.resolve(__dirname, 'backend');
      const venvPython = path.join(backendDir, '.venv', 'bin', 'python');
      const dbPath = path.join(backendDir, 'privacy_cloud.db');
      const seedScript = path.join(backendDir, 'seed.py');

      if (!fs.existsSync(venvPython)) {
        return;
      }

      const stopBackend = () => {
        if (backendProcess && !backendProcess.killed) {
          backendProcess.kill('SIGTERM');
          backendProcess = null;
        }
      };

      server.httpServer?.once('close', stopBackend);
      process.once('exit', stopBackend);

      void isPortReachable('127.0.0.1', 8001).then((alreadyRunning) => {
        if (alreadyRunning) {
          return;
        }

        const backendEnv: NodeJS.ProcessEnv = {
          ...process.env,
          PYTHONPATH: backendDir,
        };

        if (!fs.existsSync(dbPath) && fs.existsSync(seedScript)) {
          try {
            execFileSync(venvPython, [seedScript], {
              cwd: backendDir,
              env: backendEnv,
              stdio: 'ignore',
            });
          } catch {
            // Игнорируем ошибку автосидирования, чтобы не блокировать Vite dev server
          }
        }

        backendProcess = spawn(
          venvPython,
          ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8001'],
          {
            cwd: backendDir,
            env: backendEnv,
            stdio: 'ignore',
          },
        );
        backendProcess.on('exit', () => {
          backendProcess = null;
        });
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      autoStartCloudBackendPlugin(),
      strictCspMetaPlugin(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'theme-init.js',
        ],
        devOptions: {
          enabled: true,
          type: 'module',
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
        manifest: {
          id: '/',
          name: 'Сколько знает о тебе интернет',
          short_name: 'ЦифроСлед',
          description:
            'Интерактивный гид по цифровой приватности: всё обрабатывается локально в браузере.',
          theme_color: '#05070d',
          background_color: '#05070d',
          display: 'standalone',
          orientation: 'portrait-primary',
          scope: '/',
          start_url: '/',
          lang: 'ru',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
          ],
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/three') ||
              id.includes('@react-three/') ||
              id.includes('node_modules/postprocessing')
            ) {
              return 'three-vendor';
            }
            if (
              id.includes('node_modules/framer-motion') ||
              id.includes('node_modules/motion') ||
              id.includes('node_modules/lucide-react')
            ) {
              return 'motion-vendor';
            }
            if (id.includes('node_modules/i18next') || id.includes('react-i18next')) {
              return 'i18n-vendor';
            }
            if (
              id.includes('node_modules/react') ||
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react-router') ||
              id.includes('node_modules/zustand')
            ) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': {
          target: process.env.BACKEND_URL || 'http://127.0.0.1:8001',
          changeOrigin: true,
          rewrite: (reqPath) => reqPath.replace(/^\/api/, ''),
        },
      },
    },
  };
});
