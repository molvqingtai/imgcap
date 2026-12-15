import { imgcap } from 'imgcap'
import { extensionFor, isSupportedType } from './formats'
import type { CompressOptions, CompressOutcome, Failure } from './types'

export const outputName = (name: string, type: string): string => {
  const base = name.replace(/\.[^./\\]+$/, '') || 'image'
  return `${base}-min.${extensionFor(type)}`
}

const failed = (failure: Failure): CompressOutcome => ({ ok: false, failure })

/**
 * Compress one image with imgcap. Runs inside a Web Worker;
 * everything here is OffscreenCanvas + createImageBitmap.
 */
export async function compress(file: File, options: CompressOptions): Promise<CompressOutcome> {
  const targetBytes = Math.max(1024, Math.round(options.targetBytes))

  if (!isSupportedType(file.type)) return failed({ issue: 'unsupported' })
  if (!file.size) return failed({ issue: 'empty' })

  const outputType = options.format === 'keep' ? file.type : options.format
  if (!isSupportedType(outputType)) return failed({ issue: 'unsupported' })

  // No wrapping: whatever the browser says about the decode is what the row shows.
  const bitmap = await createImageBitmap(file)

  const originalWidth = bitmap.width
  const originalHeight = bitmap.height
  bitmap.close()

  // imgcap returns the file untouched when it already fits and the type matches.
  const blob = await imgcap(file, { targetSize: targetBytes, outputType })

  // A conversion can still come out bigger than an original that already fits
  // (a small PNG to WebP often does); keep the original in that case.
  if (blob !== file && file.size <= targetBytes && blob.size >= file.size) {
    return {
      ok: true,
      result: {
        blob: file,
        type: file.type,
        width: originalWidth,
        height: originalHeight,
        originalWidth,
        originalHeight,
        targetBytes,
        keptOriginal: true,
      },
    }
  }

  let width = originalWidth
  let height = originalHeight
  if (blob !== file) {
    const result = await createImageBitmap(blob)
    width = result.width
    height = result.height
    result.close()
  }

  return {
    ok: true,
    result: {
      blob,
      type: blob.type,
      width,
      height,
      originalWidth,
      originalHeight,
      targetBytes,
      keptOriginal: blob === file,
    },
  }
}
