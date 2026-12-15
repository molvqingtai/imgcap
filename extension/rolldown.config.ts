import { defineConfig } from 'rolldown'
import { page } from '../build/page.ts'

/* The shell: a background worker, the app page and the compression worker it
   spawns. The page is the same one the site serves — the extension only adds
   the manifest and the way in. */
export default defineConfig([
  {
    input: { index: '../web/src/main.ts', background: 'src/background.ts' },
    plugins: [
      page({
        html: 'src/index.html',
        outDir: 'dist',
        copy: [
          { from: 'src/icons', to: 'icons' },
          { from: '../web/public/fonts', to: 'fonts' },
          { from: 'src/manifest.json' },
        ],
      }),
    ],
    output: {
      dir: 'dist',
      cleanDir: true,
      format: 'esm',
      minify: true,
      entryFileNames: (chunk) => (chunk.name === 'index' ? '[name]-[hash].js' : `${chunk.name}.js`),
    },
  },
  {
    input: { worker: '../web/src/core/worker.ts' },
    output: { dir: 'dist', format: 'esm', minify: true, entryFileNames: 'worker.js' },
  },
])
