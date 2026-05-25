import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  root: '.',
  publicDir: 'public',
  base: '/',
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor': [''],
          'state-machine': ['./src/js/electron-statemachine.js'],
          'simulation': ['./src/js/simulation.js']
        },
        assetFileNames: (assetInfo) => {
          const ext = path.extname(assetInfo.name);
          if (ext === '.css') {
            return 'assets/css/[name].[hash].css';
          }
          if (['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'].includes(ext)) {
            return 'assets/images/[name].[hash].[ext]';
          }
          if (['.woff', '.woff2', '.ttf', '.eot'].includes(ext)) {
            return 'assets/fonts/[name].[hash].[ext]';
          }
          return 'assets/[name].[hash].[ext]';
        },
        chunkFileNames: 'assets/js/[name].[hash].js',
        entryFileNames: 'assets/js/[name].[hash].js'
      }
    }
  },
  experimental: {
    renderBuiltUrl(filename, { hostType, type, ssr }) {
      if (type === 'asset' && hostType === 'js') {
        return {
          runtime: `new URL('${filename}', import.meta.url).href`
        };
      }
    }
  }
});
