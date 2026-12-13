import { defineConfig } from 'vite'

// The text look is its own page, "text/index.html": the same page as
// "index.html", one folder down. The built page has relative paths, so its
// scripts and its styles are one folder up. In dev, the server gives
// "index.html" for "text/" already.
const textPage = {
  name: 'text-page',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html']
    if (!page) return
    const html = typeof page.source === 'string' ? page.source : new TextDecoder().decode(page.source)
    this.emitFile({
      type: 'asset',
      fileName: 'text/index.html',
      source: html.replace(/(href|src)="\.\//g, '$1="../'),
    })
  },
}

// In maia, the app is served under `/serve/<project>/`, and maia names that
// base in MAIA_BASE: without it, the scripts are asked at the root and the
// page stays blank. The built site has relative paths: it works at any
// address, in a folder too.
export default defineConfig(({ command }) => ({
  base: command === 'serve' ? (process.env.MAIA_BASE ?? '/') : './',
  plugins: [textPage],
  resolve: { dedupe: ['react', 'react-dom', 'tilia'] },
  // My tailnet's name, when maia is open on another device.
  server: { allowedHosts: ['.ts.net'] },
  build: { outDir: 'dist', emptyOutDir: true },
}))
