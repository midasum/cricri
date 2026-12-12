import { defineConfig } from 'vite'

// In maia, the app is served under `/serve/<project>/`, and maia names that
// base in MAIA_BASE: without it, the scripts are asked at the root and the
// page stays blank. The built site has relative paths: it works at any
// address, in a folder too.
export default defineConfig(({ command }) => ({
  base: command === 'serve' ? (process.env.MAIA_BASE ?? '/') : './',
  resolve: { dedupe: ['react', 'react-dom', 'tilia'] },
  // My tailnet's name, when maia is open on another device.
  server: { allowedHosts: ['.ts.net'] },
  build: { outDir: 'dist', emptyOutDir: true },
}))
