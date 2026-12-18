import { msg, str } from '@lit/localize'
import type { Issue, ItemStatus } from '../core/types'

/* Every line the interface prints, written once in English. `lit-localize
   extract` collects these into xliff/, the translations live there, and
   `lit-localize build` turns them into src/i18n/locales. Counted phrases
   get one message per form instead of a conditional inside the sentence, so a
   translation never has to reproduce English plural rules. */
export const strings = {
  title: () => msg('ImgCap — image compressor', { id: 'title' }),
  skip: () => msg('Skip to the file picker', { id: 'skip' }),
  note: () => msg('Image compressor', { id: 'note' }),
  github: () => msg('Source on GitHub', { id: 'github' }),
  lang: () => msg('Language', { id: 'lang' }),

  settings: () => msg('Compression settings', { id: 'settings' }),
  target: () => msg('Target size', { id: 'target' }),
  unit: () => msg('Unit', { id: 'unit' }),
  presets: () => msg('Presets', { id: 'presets' }),
  presetNone: () => msg('None', { id: 'presetNone' }),
  format: () => msg('Format', { id: 'format' }),
  auto: () => msg('Auto', { id: 'auto' }),
  reset: () => msg('Reset settings', { id: 'reset' }),
  add: () => msg('Add images', { id: 'add' }),

  queue: () => msg('Queue', { id: 'queue' }),
  dropAria: () =>
    msg('Add images. Drop files, browse, or paste from the clipboard.', { id: 'dropAria' }),
  dropTitle: () => msg('Drop images here', { id: 'dropTitle' }),
  dropBrowse: () => msg('Browse files', { id: 'dropBrowse' }),
  dropPaste: () => msg('paste with', { id: 'dropPaste' }),
  upTo: () => msg('up to 80 files', { id: 'upTo' }),
  foot: () =>
    msg('Everything runs locally in your browser — images are never uploaded.', { id: 'foot' }),
  dragDrop: () => msg('Drop to compress', { id: 'dragDrop' }),

  cmpSub: () => msg('Drag the divider to compare', { id: 'cmpSub' }),
  close: () => msg('Close', { id: 'close' }),
  original: () => msg('Original', { id: 'original' }),
  compressed: () => msg('Compressed', { id: 'compressed' }),
  reveal: () => msg('Reveal compressed image', { id: 'reveal' }),
  download: () => msg('Download', { id: 'download' }),

  clear: () => msg('Clear the queue', { id: 'clear' }),
  rowDownload: () => msg('Download', { id: 'rowDownload' }),
  rowRetry: () => msg('Try again', { id: 'rowRetry' }),
  rowRemove: () => msg('Remove', { id: 'rowRemove' }),

  status: (status: ItemStatus) => {
    switch (status) {
      case 'queued':
        return msg('Queued', { id: 'queued' })
      case 'working':
        return msg('Working', { id: 'working' })
      case 'done':
        return msg('Done', { id: 'done' })
      case 'stale':
        return msg('Outdated', { id: 'outdated' })
      case 'error':
        return msg('Failed', { id: 'failed' })
    }
  },

  empty: () => msg('No images yet', { id: 'empty' }),
  countImages: (n: number) =>
    n === 1
      ? msg(str`${n} image`, { id: 'countImagesOne' })
      : msg(str`${n} images`, { id: 'countImages' }),
  countWord: () => msg(' compressed', { id: 'countWord' }),
  countWordDone: (done: number) => msg(str` · ${done} compressed`, { id: 'countWordDone' }),
  running: (n: number) => msg(str` · ${n} running`, { id: 'running' }),
  failedCount: (n: number) => msg(str` · ${n} failed`, { id: 'failedCount' }),
  withinTarget: () => msg('· within target', { id: 'withinTarget' }),
  couldNotRead: (n: number) => msg(str`${n} could not be read`, { id: 'couldNotRead' }),
  waiting: () => msg('Waiting for the first pass', { id: 'waiting' }),
  reapplyTo: (n: number) => msg(str`Re-apply to ${n}`, { id: 'reapplyTo' }),
  downloadAll: () => msg('Download all', { id: 'downloadAll' }),
  packing: (done: number, total: number) => msg(str`Packing ${done}/${total}`, { id: 'packing' }),

  tooMany: () =>
    msg('Only 80 images can be queued at once. Add the rest after clearing.', { id: 'tooMany' }),
  duplicates: (n: number) =>
    n === 1
      ? msg(str`${n} duplicate skipped.`, { id: 'duplicatesOne' })
      : msg(str`${n} duplicates skipped.`, { id: 'duplicates' }),
  rejected: (n: number) =>
    n === 1
      ? msg(str`${n} file could not be queued.`, { id: 'rejectedOne' })
      : msg(str`${n} files could not be queued.`, { id: 'rejected' }),
  reapplyFirst: () =>
    msg('Re-apply the current settings before downloading.', { id: 'reapplyFirst' }),
  packed: (n: number, suffix: string) =>
    n === 1
      ? msg(str`Packed ${n} image into one ZIP${suffix}.`, { id: 'packedOne' })
      : msg(str`Packed ${n} images into one ZIP${suffix}.`, { id: 'packed' }),
  packedSuffix: (n: number) => msg(str` (${n} awaiting re-apply)`, { id: 'packedSuffix' }),
  zipFailed: (reason: string) => msg(str`Could not build the ZIP: ${reason}`, { id: 'zipFailed' }),

  metaFrom: (w: number, h: number) => msg(str`from ${w}×${h}`, { id: 'metaFrom' }),
  kept: () => msg('skipped', { id: 'kept' }),
  issue: (issue: Issue) => {
    switch (issue) {
      case 'unsupported':
        return msg('Unsupported format — use JPG, PNG, WebP or AVIF.', { id: 'errUnsupported' })
      case 'empty':
        return msg('This file is empty.', { id: 'errEmpty' })
      case 'tooLarge':
        return msg('Larger than 200 MB.', { id: 'errTooLarge' })
    }
  },
  errFailed: () => msg('Compression failed.', { id: 'errFailed' }),

  statOriginal: () => msg('Original', { id: 'statOriginal' }),
  statOutput: () => msg('Output', { id: 'statOutput' }),
  statSaved: () => msg('Saved', { id: 'statSaved' }),
  statDimensions: () => msg('Dimensions', { id: 'statDimensions' }),
  statResolution: () => msg('Resolution', { id: 'statResolution' }),
  statFormat: () => msg('Format', { id: 'statFormat' }),
  statTarget: () => msg('Target', { id: 'statTarget' }),
  savedDown: (size: string, delta: string) => msg(str`−${size} · ${delta}`, { id: 'savedDown' }),
  savedUp: (size: string, delta: string) => msg(str`+${size} · ${delta}`, { id: 'savedUp' }),
  savedNone: () => msg('none', { id: 'savedNone' }),
}
