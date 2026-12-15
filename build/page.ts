import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { transform } from 'lightningcss'
import type { Plugin } from 'rolldown'

/** Short, url-safe digest of a file's contents. */
const digest = (input: string | Uint8Array) =>
  createHash('sha256').update(input).digest('base64url').slice(0, 8)

export interface PageOptions {
  /** The page to build, relative to the package. */
  html: string
  /** Where the finished site goes, relative to the package. */
  outDir: string
  /** Folders copied as they are: the contents of `from` land in `outDir/to`. */
  copy?: { from: string; to?: string }[]
}

/**
 * The non-JS half of a build: takes the page's own references to scripts and
 * stylesheets, swaps them for hashed files, and writes the page back out.
 */
export function page({ html, outDir, copy = [] }: PageOptions): Plugin {
  return {
    name: 'imgcap:page',

    writeBundle(options) {
      const dir = options.dir ?? outDir
      for (const { from, to = '' } of copy) {
        const source = path.resolve(from)
        if (fs.statSync(source).isFile()) {
          fs.mkdirSync(dir, { recursive: true })
          fs.copyFileSync(source, path.join(dir, to || path.basename(source)))
          continue
        }
        fs.mkdirSync(path.join(dir, to), { recursive: true })
        for (const entry of fs.readdirSync(source)) {
          fs.cpSync(path.join(source, entry), path.join(dir, to, entry), { recursive: true })
        }
      }
    },

    generateBundle(_options, bundle) {
      /* Scripts are emitted by the bundler; a stylesheet is one file in, one
         file out, so it only needs a name of its own. */
      const scripts = new Map<string, string>()
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk' && file.facadeModuleId)
          scripts.set(path.resolve(file.facadeModuleId), file.fileName)
      }

      const source = fs.readFileSync(html, 'utf8')
      const dir = path.dirname(path.resolve(html))
      const emit = this.emitFile.bind(this)

      const rewritten = source.replace(
        /\b(src|href)="(\.{1,2}\/[^"]+\.(?:ts|js|css))"/g,
        (whole, attribute, ref) => {
          const file = path.resolve(dir, ref)

          const script = scripts.get(file)
          if (script) return `${attribute}="./${script}"`

          if (file.endsWith('.css')) {
            const { code } = transform({
              filename: file,
              code: fs.readFileSync(file),
              minify: true,
            })
            const name = `${path.basename(file, '.css')}-${digest(code)}.css`
            emit({ type: 'asset', fileName: name, source: code })
            return `${attribute}="./${name}"`
          }

          return whole
        },
      )

      this.emitFile({ type: 'asset', fileName: path.basename(html), source: rewritten })
    },
  }
}
