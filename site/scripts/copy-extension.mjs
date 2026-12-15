/**
 * Parcel bundles the page and the service worker; the manifest is ours, so it
 * is copied in next to them, with the service worker's real file name filled
 * in and the toolbar icons it names.
 */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist/extension')

const worker = fs
  .readdirSync(path.join(dist, 'src/extension'))
  .find((name) => name.startsWith('background') && name.endsWith('.js'))

if (!worker) throw new Error('no background bundle in dist/extension')

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/extension/manifest.json'), 'utf8'))
manifest.background.service_worker = `src/extension/${worker}`

fs.writeFileSync(path.join(dist, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)

/* Parcel ships a URL import map next to the bundles. The page resolves its
   worker through the inlined map already, and an extension page refuses inline
   scripts, so the tag only produces a console violation. */
const page = path.join(dist, 'index.html')
const html = fs.readFileSync(page, 'utf8')
fs.writeFileSync(page, html.replace(/<script type=importmap>[^]*?<\/script>/, ''))

for (const size of [16, 32, 48, 128]) {
  const name = `icon-${size}.png`
  fs.copyFileSync(path.join(root, 'icons', name), path.join(dist, name))
}

console.log(`manifest.json -> background ${manifest.background.service_worker}`)
