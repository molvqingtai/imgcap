import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveZip } from '../../web/src/core/download'
import { buildZip } from '../../web/src/core/zip'

const archiveName = /^imgcap-\d{8}-\d{4}\.zip$/

describe('ZIP export', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('opens the picker during the click and finishes writing the selected file', async () => {
    const root = await navigator.storage.getDirectory()
    const name = `test-${crypto.randomUUID()}.zip`
    const file = await root.getFileHandle(name, { create: true })
    try {
      const pick = vi.fn().mockResolvedValue(file)
      vi.stubGlobal('showSaveFilePicker', pick)
      const zip = await buildZip([{ name: 'photo.png', blob: new Blob(['test']) }])
      const build = vi.fn().mockResolvedValue(zip)
      const pending = saveZip(build)
      expect(pick).toHaveBeenCalledWith({
        suggestedName: expect.stringMatching(archiveName),
        types: [{ description: 'ZIP', accept: { 'application/zip': ['.zip'] } }],
        excludeAcceptAllOption: true,
      })
      expect(build).not.toHaveBeenCalled()
      expect(await pending).toBe(true)
      expect(await (await file.getFile()).arrayBuffer()).toEqual(await zip.arrayBuffer())
    } finally {
      await root.removeEntry(name)
    }
  })

  it('does not pack or download anything when the picker is cancelled', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.stubGlobal(
      'showSaveFilePicker',
      vi.fn().mockRejectedValue(new DOMException('', 'AbortError')),
    )
    const build = vi.fn()
    expect(await saveZip(build)).toBe(false)
    expect(build).not.toHaveBeenCalled()
    expect(click).not.toHaveBeenCalled()
  })

  it('uses one ordinary ZIP download when the picker is unavailable', async () => {
    vi.stubGlobal('showSaveFilePicker', undefined)
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    expect(await saveZip(() => buildZip([]))).toBe(true)
    expect(click).toHaveBeenCalledOnce()
    expect(click.mock.contexts[0]).toMatchObject({ download: expect.stringMatching(archiveName) })
  })

  it('reports a write failure without starting a second download', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const failure = new DOMException('Write failed', 'AbortError')
    const stream = new WritableStream({ write: () => Promise.reject(failure) })
    vi.stubGlobal('showSaveFilePicker', async () => ({ createWritable: async () => stream }))
    await expect(saveZip(() => buildZip([]))).rejects.toBe(failure)
    expect(click).not.toHaveBeenCalled()
  })
})
