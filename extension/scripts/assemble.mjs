/**
 * The extension is a shell: the app itself is the very build the site ships, so
 * this lays web/dist down next to the service worker instead of compiling the
 * app a second time, then adds the manifest and the toolbar icons.
 */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const app = path.resolve(root, '../web/dist')

if (!fs.existsSync(path.join(app, 'index.html'))) {
  throw new Error('web/dist is missing — build the web package first')
}

const worker = fs.readdirSync(dist).find((name) => name.startsWith('background') && name.endsWith('.js'))
if (!worker) throw new Error('no background bundle in extension/dist')

/* Only the service worker survives from Parcel's own output; the rest of the
   directory is the shared app build. */
for (const name of fs.readdirSync(dist)) {
  if (name !== worker) fs.rmSync(path.join(dist, name), { recursive: true, force: true })
}

fs.cpSync(app, dist, { recursive: true })

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'))
manifest.background.service_worker = worker
fs.writeFileSync(path.join(dist, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)

for (const size of [16, 32, 48, 128]) {
  fs.copyFileSync(path.join(root, 'icons', `icon-${size}.png`), path.join(dist, `icon-${size}.png`))
}

console.log(`extension assembled from web/dist (service worker: ${worker})`)
