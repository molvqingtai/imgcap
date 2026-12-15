import { computed, signal } from '@lit-labs/signals'
import { SUPPORTED_TYPES } from './formats'
import type { CompressOptions, Format, Unit } from './types'

const SETTINGS_KEY = 'imgcap.settings.v1'

const FORMATS: readonly Format[] = ['keep', ...SUPPORTED_TYPES]

export const PRESETS_KB = [100, 250, 500, 1024, 2048]

export interface SettingsValues {
  amount: number
  unit: Unit
  format: Format
}

const DEFAULTS: SettingsValues = { amount: 500, unit: 'KB', format: 'keep' }

/** Target size and output format, remembered between visits. Every field is a
    signal, so whatever reads one re-renders when it changes. */
export class Settings {
  readonly amount = signal(DEFAULTS.amount)
  readonly unit = signal<Unit>(DEFAULTS.unit)
  readonly format = signal<Format>(DEFAULTS.format)

  readonly unitBytes = computed(() => (this.unit.get() === 'MB' ? 1024 * 1024 : 1024))

  /** At least 1 KB, whatever was typed. */
  readonly bytes = computed(() =>
    Math.max(1024, Math.round(Number(this.amount.get() || 0) * this.unitBytes.get())),
  )

  /** Identifies the settings a result was made with. */
  readonly signature = computed(() => `${this.bytes.get()}|${this.format.get()}`)

  readonly options = computed<CompressOptions>(() => ({
    targetBytes: this.bytes.get(),
    format: this.format.get(),
  }))

  /** Which preset the current target matches, if any. */
  readonly preset = computed(() => {
    const bytes = this.bytes.get()
    const match = PRESETS_KB.find((kb) => kb * 1024 === bytes)
    return match ? String(match) : ''
  })

  /** How the amount is printed in the field: no more than the unit needs. */
  readonly amountText = computed(() => {
    const number = Number(this.amount.get()) || 0
    if (this.unit.get() === 'MB') return String(Math.round(number * 1000) / 1000)
    return String(Math.round(number * 100) / 100)
  })

  constructor() {
    this.load()
  }

  setAmount(amount: number): void {
    this.amount.set(amount)
    this.persist()
  }

  /** What the field shows when it loses focus. */
  normalizeAmount(): void {
    const minimum = this.unit.get() === 'MB' ? 0.001 : 1
    const amount = this.amount.get()
    if (!amount || !(amount >= minimum)) this.amount.set(minimum)
    this.persist()
  }

  setUnit(unit: Unit): void {
    // 500 KB -> 0.49 MB, not 500 MB.
    const bytes = Number(this.amount.get() || 0) * this.unitBytes.get()
    this.unit.set(unit)
    this.amount.set(bytes / this.unitBytes.get())
    if (!this.amount.get() || this.bytes.get() < 1024) this.amount.set(unit === 'MB' ? 0.001 : 1)
    this.persist()
  }

  applyPreset(kb: number): void {
    const asMb = kb >= 1024 && kb % 1024 === 0
    this.unit.set(asMb ? 'MB' : 'KB')
    this.amount.set(asMb ? kb / 1024 : kb)
    this.persist()
  }

  setFormat(format: Format): void {
    this.format.set(format)
    this.persist()
  }

  reset(): void {
    this.amount.set(DEFAULTS.amount)
    this.unit.set(DEFAULTS.unit)
    this.format.set(DEFAULTS.format)
    this.persist()
  }

  private load(): void {
    try {
      const saved = JSON.parse(
        localStorage.getItem(SETTINGS_KEY) || 'null',
      ) as Partial<SettingsValues> | null
      if (!saved) return
      const amount = Number(saved.amount)
      if (amount > 0) this.amount.set(amount)
      if (saved.unit === 'MB' || saved.unit === 'KB') this.unit.set(saved.unit)
      if (saved.format && FORMATS.includes(saved.format)) this.format.set(saved.format)
    } catch {
      /* private mode */
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          amount: this.amount.get(),
          unit: this.unit.get(),
          format: this.format.get(),
        }),
      )
    } catch {
      /* private mode */
    }
  }
}
