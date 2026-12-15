/**
 * Numbers on screen. Calculations keep full precision; only what is printed
 * gets rounded, and only to one decimal.
 */

export function percentValue(saved: number, original: number): number {
  return original ? (saved / original) * 100 : 0
}

const trimZeros = (text: string): string => text.replace(/\.?0+$/, '')

export function percentLabel(value: number): string {
  const abs = Math.abs(value)
  if (abs < 0.05) return '0%'
  const sign = value > 0 ? '−' : '+'
  // Savings stop at 99.9% because nothing shrinks to nothing, while growth has
  // no ceiling.
  return `${sign}${trimZeros((value > 0 ? Math.min(99.9, abs) : abs).toFixed(1))}%`
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index++
  }
  if (index === 0) return `${Math.round(value)} B`
  return `${trimZeros(value.toFixed(1))} ${units[index]}`
}

export function prettyType(type: string): string {
  if (!type) return 'unknown'
  if (type === 'image/jpeg') return 'JPG'
  if (type === 'image/png') return 'PNG'
  if (type === 'image/webp') return 'WebP'
  if (type === 'image/avif') return 'AVIF'
  return type.replace('image/', '').toUpperCase()
}
