import {createRequire} from 'node:module';
import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const tsMajorVersion = Number(String(ts.versionMajorMinor ?? '5.0').split('.')[0]);

const baseConfigs = [
  {
    ignores: ['dist', 'dev-dist', 'node_modules', '.playwright-cli', 'backend'],
  },
  {
    files: ['**/*.{js,mjs}'],
    ...js.configs.recommended,
  },
];

// typescript-eslint пока не поддерживает TypeScript 7.x; подключаем его для TS 5/6
if (tsMajorVersion < 7) {
  const tseslint = await import('typescript-eslint');
  baseConfigs.push(
    ...tseslint.default.configs.recommended,
    {
      files: ['src/**/*.{ts,tsx}'],
      plugins: {
        'react-hooks': reactHooks,
      },
      rules: {
        ...reactHooks.configs.recommended.rules,
        '@typescript-eslint/no-unused-vars': [
          'error',
          {argsIgnorePattern: '^_', varsIgnorePattern: '^_'},
        ],
      },
    },
  );
}

baseConfigs.push(eslintConfigPrettier);

export default baseConfigs;
