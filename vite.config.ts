import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@rgss': path.resolve(__dirname, 'src/rgss'),
      '@data': path.resolve(__dirname, 'src/data'),
      '@systems': path.resolve(__dirname, 'src/systems'),
      '@scenes': path.resolve(__dirname, 'src/scenes'),
      '@shell': path.resolve(__dirname, 'src/shell'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
