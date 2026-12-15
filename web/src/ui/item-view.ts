import { percentLabel, percentValue } from '../core/format'
import { prettyType } from '../core/formats'
import type { Item, Result } from '../core/types'
import { strings } from '../i18n/strings'

/** Whether the result came out at a different size than the original. */
export const isResized = (result: Result): boolean =>
  result.width !== result.originalWidth || result.height !== result.originalHeight

/** "JPG → WebP", or just the one label when the format did not change. */
export const typeLabel = (from: string, to: string): string => {
  const input = prettyType(from)
  const output = prettyType(to)
  return input === output ? output : `${input} → ${output}`
}

/** The chip beside a finished row's numbers, and whether it grew. */
export const deltaOf = (item: Item, result: Result): { text: string; warn: boolean } => {
  if (result.keptOriginal) return { text: strings.kept(), warn: false }
  const percent = percentValue(item.size - result.blob.size, item.size)
  return { text: percentLabel(percent), warn: percent < 0 }
}

/** What an errored row says under its name. */
export const errorText = (item: Item): string => {
  if (item.issue) return strings.issue(item.issue)
  if (item.error?.issue) return strings.issue(item.error.issue)
  return item.error?.message || strings.errFailed()
}
