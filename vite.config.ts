import { defineConfig } from 'vite';

// `vite build --mode demo` (npm run build:demo) makes the demo-only site published to GitHub Pages: no server, it opens straight into the demo.
export default defineConfig(({ mode }) => ({
  root: '.',
  publicDir: 'public',
  base: mode === 'demo' ? process.env.DEMO_BASE || '/ems-fleet/' : '/',
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', emptyOutDir: true, sourcemap: false, target: 'es2022' },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8787' } },
}));
