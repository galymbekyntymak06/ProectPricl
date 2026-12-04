import path from 'path';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: ['node_modules', 'dist', 'src/utils/digitalTwinGeometry.test.ts'],
    include: [
      'src/**/*.test.tsx',
      'src/utils/fingerprint.test.ts',
      'src/utils/passwordStrength.test.ts',
      'src/features/tracking/tracking.test.ts',
      'src/features/quest/questEngine.test.ts',
      'src/utils/privacyIndex.test.ts',
      'src/utils/permissions.test.ts',
      'src/utils/dashboardCharts.test.ts',
      'src/utils/practicalTools.test.ts',
      'src/components/background/**/*.test.ts',
    ],
  },
});
