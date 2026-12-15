import { defineConfig } from 'rolldown'
import { page } from '../build/page.ts'

/* The page and its service worker, then the compression worker on its own:
   the worker shares comctx with the page, and bundling both together would
   hand the page a chunk carrying the compressor. */
export default defineConfig([
  {
    input: { index: 'src/main.ts', sw: 'src/sw.ts' },
    plugins: [page({ html: 'src/index.html', outDir: 'dist', copy: [{ from: 'public' }] })],
    output: {
      dir: 'dist',
      cleanDir: true,
      format: 'esm',
      minify: true,
      entryFileNames: (chunk) => (chunk.name === 'index' ? '[name]-[hash].js' : `${chunk.name}.js`),
    },
  },
  {
    input: { worker: 'src/core/worker.ts' },
    output: { dir: 'dist', format: 'esm', minify: true, entryFileNames: 'worker.js' },
  },
])
