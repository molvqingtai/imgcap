/** Hands a blob to the browser's downloader. */
export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

/** Ask while the click is still active. Packing a large queue can take seconds. */
export async function saveZip(build: () => Promise<Blob>): Promise<boolean> {
  const options = {
    suggestedName: `imgcap-${stamp()}.zip`,
    types: [{ description: 'ZIP', accept: { 'application/zip': ['.zip'] } }],
    excludeAcceptAllOption: true,
  }
  const browser = window as Window & {
    showSaveFilePicker?: (opts: typeof options) => Promise<FileSystemFileHandle>
  }

  if (typeof browser.showSaveFilePicker !== 'function') {
    saveBlob(await build(), options.suggestedName)
    return true
  }

  let handle: FileSystemFileHandle
  try {
    handle = await browser.showSaveFilePicker(options)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return false
    throw error
  }

  const archive = await build()
  await archive.stream().pipeTo(await handle.createWritable())
  return true
}

/** The archive name: imgcap-20261215-1142.zip */
function stamp(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
}
