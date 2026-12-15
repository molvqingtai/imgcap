import type { Format, Unit } from './types'

const SETTINGS_KEY = 'imgcap.settings.v1'

const FORMATS: Format[] = ['keep', 'image/webp', 'image/jpeg', 'image/png', 'image/avif']

export const PRESETS_KB = [100, 250, 500, 1024, 2048]

export interface SettingsValues {
  amount: number
  unit: Unit
  format: Format
}

const DEFAULTS: SettingsValues = { amount: 500, unit: 'KB', format: 'keep' }

/** Target size and output format, remembered between visits. */
export class Settings {
  amount = DEFAULTS.amount
  unit: Unit = DEFAULTS.unit
  format: Format = DEFAULTS.format

  private listeners = new Set<() => void>()

  constructor() {
    this.load()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  get unitBytes(): number {
    return this.unit === 'MB' ? 1024 * 1024 : 1024
  }

  /** At least 1 KB, whatever was typed. */
  get bytes(): number {
    return Math.max(1024, Math.round(Number(this.amount || 0) * this.unitBytes))
  }

  get signature(): string {
    return `${this.bytes}|${this.format}`
  }

  get options(): { targetBytes: number; format: Format } {
    return { targetBytes: this.bytes, format: this.format }
  }

  /** How the amount is printed in the field: no more than the unit needs. */
  formatAmount(amount = this.amount): string {
    const number = Number(amount) || 0
    if (this.unit === 'MB') return String(Math.round(number * 1000) / 1000)
    return String(Math.round(number * 100) / 100)
  }

  setAmount(amount: number): void {
    this.amount = amount
    this.persist()
    this.emit()
  }

  /** What the field shows when it loses focus. */
  normalizeAmount(): void {
    const minimum = this.unit === 'MB' ? 0.001 : 1
    if (!this.amount || !(this.amount >= minimum)) this.amount = minimum
    this.persist()
    this.emit()
  }

  setUnit(unit: Unit): void {
    // 500 KB -> 0.49 MB, not 500 MB.
    const bytes = Number(this.amount || 0) * this.unitBytes
    this.unit = unit
    this.amount = bytes / this.unitBytes
    if (!this.amount || this.bytes < 1024) this.amount = this.unit === 'MB' ? 0.001 : 1
    this.persist()
    this.emit()
  }

  applyPreset(kb: number): void {
    const asMb = kb >= 1024 && kb % 1024 === 0
    this.unit = asMb ? 'MB' : 'KB'
    this.amount = asMb ? kb / 1024 : kb
    this.persist()
    this.emit()
  }

  setFormat(format: Format): void {
    this.format = format
    this.persist()
    this.emit()
  }

  reset(): void {
    this.amount = DEFAULTS.amount
    this.unit = DEFAULTS.unit
    this.format = DEFAULTS.format
    this.persist()
    this.emit()
  }

  /** Which preset the current target matches, if any. */
  matchingPreset(): string {
    const bytes = this.bytes
    const match = PRESETS_KB.find((kb) => kb * 1024 === bytes)
    return match ? String(match) : ''
  }

  private emit(): void {
    for (const listener of this.listeners) listener()
  }

  private load(): void {
    try {
      const saved = JSON.parse(
        localStorage.getItem(SETTINGS_KEY) || 'null',
      ) as Partial<SettingsValues> | null
      if (!saved) return
      const amount = Number(saved.amount)
      if (amount > 0) this.amount = amount
      if (saved.unit === 'MB' || saved.unit === 'KB') this.unit = saved.unit
      if (saved.format && FORMATS.includes(saved.format)) this.format = saved.format
    } catch {
      /* private mode */
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ amount: this.amount, unit: this.unit, format: this.format }),
      )
    } catch {
      /* private mode */
    }
  }
}
