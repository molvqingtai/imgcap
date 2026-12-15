const THUMB_WIDTH = 96

const cache = new WeakMap<File, Promise<string>>()

/* Decoding a 12 megapixel photo to paint a 34px square is the single most
   expensive thing a long queue does, and it would happen again every time a
   row scrolls into view. Render one small bitmap per file instead and keep the
   original for the compare dialog. */
async function render(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { resizeWidth: THUMB_WIDTH, resizeQuality: 'low' })
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.8 })
  return URL.createObjectURL(blob)
}

/** A small preview of the file, made once however many times it is asked for. */
export function thumbnail(file: File): Promise<string> {
  let pending = cache.get(file)
  if (!pending) {
    pending = render(file)
    cache.set(file, pending)
  }
  return pending
}

/** Lets the preview go once its row is gone for good. */
export function dropThumbnail(file: File): void {
  const pending = cache.get(file)
  if (!pending) return
  cache.delete(file)
  pending.then(URL.revokeObjectURL, () => {})
}
