/**
 * Packs the built extension (extension/dist) into a zip the Chrome Web Store
 * and a manual "Load unpacked" both accept, named after the workspace version.
 *
 *   node scripts/pack-extension.mjs
 *
 * Writes .output/imgcap-<version>-chrome.zip.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'extension/dist')
const outDir = path.join(root, '.output')

const { name, version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))

/* The build stamps whatever version the source manifest carries; the release
   version lives in package.json, which semantic-release bumps first. */
const manifestPath = path.join(dist, 'manifest.json')
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
if (manifest.version !== version) {
  manifest.version = version
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let value = i
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    table[i] = value >>> 0
  }
  return table
})()

const crc32 = (bytes) => {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const dosTime = (date) => ({
  time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
  date:
    ((Math.max(1980, date.getFullYear()) - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate(),
})

/** Every file under dir, as forward-slash paths relative to it, sorted. */
function walk(dir, prefix = '') {
  const entries = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) entries.push(...walk(full, rel))
    else entries.push({ rel, full })
  }
  return entries.sort((a, b) => a.rel.localeCompare(b.rel))
}

const files = walk(dist)
const stamp = dosTime(new Date())
const chunks = []
const central = []
let offset = 0

for (const { rel, full } of files) {
  const nameBytes = Buffer.from(rel, 'utf8')
  const bytes = fs.readFileSync(full)
  const deflated = zlib.deflateRawSync(bytes, { level: 9 })
  const useDeflate = deflated.length < bytes.length
  const data = useDeflate ? deflated : bytes
  const method = useDeflate ? 8 : 0
  const crc = crc32(bytes)

  const local = Buffer.alloc(30 + nameBytes.length)
  local.writeUInt32LE(0x04034b50, 0)
  local.writeUInt16LE(20, 4)
  local.writeUInt16LE(0x0800, 6) // UTF-8 names
  local.writeUInt16LE(method, 8)
  local.writeUInt16LE(stamp.time, 10)
  local.writeUInt16LE(stamp.date, 12)
  local.writeUInt32LE(crc, 14)
  local.writeUInt32LE(data.length, 18)
  local.writeUInt32LE(bytes.length, 22)
  local.writeUInt16LE(nameBytes.length, 26)
  local.writeUInt16LE(0, 28)
  nameBytes.copy(local, 30)

  const record = Buffer.alloc(46 + nameBytes.length)
  record.writeUInt32LE(0x02014b50, 0)
  record.writeUInt16LE(20, 4)
  record.writeUInt16LE(20, 6)
  record.writeUInt16LE(0x0800, 8)
  record.writeUInt16LE(method, 10)
  record.writeUInt16LE(stamp.time, 12)
  record.writeUInt16LE(stamp.date, 14)
  record.writeUInt32LE(crc, 16)
  record.writeUInt32LE(data.length, 20)
  record.writeUInt32LE(bytes.length, 24)
  record.writeUInt16LE(nameBytes.length, 28)
  record.writeUInt32LE(offset, 42)
  nameBytes.copy(record, 46)

  chunks.push(local, data)
  central.push(record)
  offset += local.length + data.length
}

const directory = Buffer.concat(central)
const end = Buffer.alloc(22)
end.writeUInt32LE(0x06054b50, 0)
end.writeUInt16LE(files.length, 8)
end.writeUInt16LE(files.length, 10)
end.writeUInt32LE(directory.length, 12)
end.writeUInt32LE(offset, 16)

fs.mkdirSync(outDir, { recursive: true })
const zipName = `${name}-${version}-chrome.zip`
const zipPath = path.join(outDir, zipName)
fs.writeFileSync(zipPath, Buffer.concat([...chunks, directory, end]))
console.log(`${path.relative(root, zipPath)} (${files.length} files, ${(fs.statSync(zipPath).size / 1024).toFixed(1)} kB)`)