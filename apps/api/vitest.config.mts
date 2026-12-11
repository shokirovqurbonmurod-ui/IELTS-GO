import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    // e2e tests share one database: run files sequentially
    fileParallelism: false,
    testTimeout: 20000,
  },
  // SWC emits decorator metadata, required by Nest dependency injection
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
