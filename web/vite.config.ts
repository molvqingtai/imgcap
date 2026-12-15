import { defineConfig } from 'vite'

/* The page and the shell worker. The compression worker needs no entry of its
   own: pool.ts asks for it with `new Worker(new URL(...))`, which Vite follows
   and bundles into the assets folder. Only the shell worker keeps a name the
   page can find after a deploy. */
export default defineConfig({
  root: 'src',
  publicDir: '../public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2022',
    modulePreload: false,
    rolldownOptions: {
      input: { index: 'index.html', sw: 'sw.ts' },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
})
