/* The four formats the app handles, in one table. The worker boundary, the
   picker, file names and the format copy all read from here. */
export const FORMATS = [
  { mime: 'image/jpeg', label: 'JPG', ext: 'jpg' },
  { mime: 'image/png', label: 'PNG', ext: 'png' },
  { mime: 'image/webp', label: 'WebP', ext: 'webp' },
  { mime: 'image/avif', label: 'AVIF', ext: 'avif' },
] as const

export type MimeType = (typeof FORMATS)[number]['mime']

export const SUPPORTED_TYPES: readonly MimeType[] = FORMATS.map((format) => format.mime)

export const FORMAT_SUMMARY = FORMATS.map((format) => format.label).join(' · ')

export const isSupportedType = (type: string): type is MimeType =>
  FORMATS.some((format) => format.mime === type)

export const extensionFor = (type: string): string =>
  FORMATS.find((format) => format.mime === type)?.ext ?? 'img'

export const prettyType = (type: string): string =>
  !type
    ? 'unknown'
    : (FORMATS.find((format) => format.mime === type)?.label ??
      type.replace('image/', '').toUpperCase())
