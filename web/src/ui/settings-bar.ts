import { LitElement, css, html } from 'lit'
import type { I18n } from '../core/i18n'
import { PRESETS_KB, type Settings } from '../core/settings'
import type { Format, Unit } from '../core/types'
import './choice-picker'
import type { PickerOption } from './choice-picker'
import { icon } from './icons'
import { controls, reset } from './styles'

const PRESET_TEXT: Record<number, string> = { 1024: '1 MB', 2048: '2 MB' }

const UNITS: PickerOption[] = [
  { value: 'KB', label: 'KB' },
  { value: 'MB', label: 'MB' },
]

const FORMATS: PickerOption[] = [
  { value: 'keep', label: 'Auto' },
  { value: 'image/webp', label: 'WebP' },
  { value: 'image/jpeg', label: 'JPG' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/avif', label: 'AVIF' },
]

/** Target size, presets and output format — one strip above the queue. */
export class SettingsBar extends LitElement {
  static properties = {
    settings: { attribute: false },
    i18n: { attribute: false },
    text: { state: true },
  }

  static styles = [
    reset,
    controls,
    css`
      :host {
        display: block;
      }

      .settings {
        display: flex;
        align-items: center;
        gap: 20px;
        width: min(var(--shell), 100% - 32px);
        margin: 12px auto 0;
        padding: 10px 14px;
        border: 1px solid var(--line);
        border-radius: var(--r-lg);
        background: var(--surface);
        box-shadow: var(--shadow-1);
      }

      .setting {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .setting__label {
        font: 500 11px/1 var(--sans);
        text-transform: uppercase;
        letter-spacing: 0.07em;
        color: var(--muted);
        white-space: nowrap;
      }

      .target {
        position: relative;
        display: flex;
        align-items: stretch;
        height: 30px;
        border: 1px solid var(--line-2);
        border-radius: var(--r-sm);
        background: var(--surface);
        transition: border-color 0.14s ease;
      }

      .target:focus-within {
        border-color: var(--ink);
      }

      .target__input {
        width: 64px;
        padding: 0 8px;
        border: 0;
        background: none;
        font: 500 13px/1 var(--mono);
        color: var(--ink);
        font-variant-numeric: tabular-nums;
      }

      .target__input:focus {
        outline: none;
      }

      .chips {
        display: flex;
        gap: 4px;
      }

      .chip {
        height: 26px;
        min-width: 34px;
        padding: 0 8px;
        border: 1px solid transparent;
        border-radius: 7px;
        background: var(--surface-3);
        color: var(--ink-2);
        font: 500 11px/1 var(--mono);
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        transition:
          background 0.14s ease,
          color 0.14s ease;
      }

      .chip:hover {
        background: #e8eddf;
      }

      .chip[aria-pressed='true'] {
        border-color: var(--ink);
        background: var(--ink);
        color: var(--lime);
      }

      /* the preset list box only exists where the chips do not fit */
      choice-picker[layout='presets'] {
        display: none;
      }

      .settings__end {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-left: auto;
      }

      .iconbtn--reset {
        margin-left: -6px;
      }

      .iconbtn--reset:hover {
        color: var(--ink);
      }

      @media (max-width: 1060px) {
        .settings {
          flex-wrap: wrap;
          gap: 10px 18px;
        }

        .settings__end {
          margin-left: auto;
        }
      }

      @media (max-width: 780px) {
        .settings {
          width: min(var(--shell), 100% - 20px);
          margin: 10px 10px 0;
          gap: 10px 18px;
          padding: 10px;
        }

        .iconbtn--reset {
          display: none;
        }

        .setting {
          flex: 1 1 0;
          min-width: 0;
        }

        .chips {
          display: none;
        }

        choice-picker[layout='presets'] {
          display: flex;
        }

        .target {
          min-width: 0;
        }

        .target__input {
          flex: 1;
          width: auto;
          min-width: 0;
        }

        .settings__end {
          order: 4;
        }
      }

      @media (max-width: 560px) {
        .settings {
          align-items: flex-end;
        }

        .setting {
          flex-direction: column;
          align-items: stretch;
          gap: 4px;
        }

        .setting__label {
          font-size: 10px;
        }

        .settings__end {
          width: 100%;
        }

        .settings__end .btn {
          flex: 1;
          justify-content: center;
        }
      }
    `,
  ]

  settings!: Settings
  i18n!: I18n
  text = ''

  private offSettings?: () => void
  private offI18n?: () => void
  private seeded = false

  connectedCallback(): void {
    super.connectedCallback()
    this.bind()
  }

  disconnectedCallback(): void {
    this.offSettings?.()
    this.offI18n?.()
    this.offSettings = undefined
    this.offI18n = undefined
    super.disconnectedCallback()
  }

  willUpdate(): void {
    this.bind()
    if (!this.seeded && this.settings) {
      this.seeded = true
      this.text = this.settings.formatAmount()
    }
  }

  render() {
    const t = (key: string, vars?: Record<string, unknown>) => this.i18n.t(key, vars)
    const bytes = this.settings.bytes
    const preset = this.settings.matchingPreset()

    return html`
      <section class="settings" aria-label=${t('settings')}>
        <div class="setting">
          <label class="setting__label" for="target">${t('target')}</label>
          <div class="target">
            <input
              class="target__input"
              id="target"
              type="number"
              inputmode="decimal"
              min="1"
              max="500000"
              step="any"
              .value=${this.text}
              @input=${this.onInput}
              @blur=${this.onBlur}
            />
            <choice-picker
              layout="unit"
              .options=${UNITS}
              .value=${this.settings.unit}
              aria-label=${t('unit')}
              @pick=${this.onPickUnit}
            ></choice-picker>
          </div>
        </div>

        <div class="setting setting--presets">
          <span class="setting__label" id="presetsLabel">${t('presets')}</span>
          <div class="chips" role="group" aria-labelledby="presetsLabel">
            ${PRESETS_KB.map(
              (kb) => html`
                <button
                  class="chip"
                  type="button"
                  aria-pressed=${String(bytes === kb * 1024)}
                  @click=${() => this.settings.applyPreset(kb)}
                >
                  ${PRESET_TEXT[kb] ?? String(kb)}
                </button>
              `,
            )}
          </div>
          <choice-picker
            layout="presets"
            .options=${[
              { value: '', label: t('presetNone') },
              ...PRESETS_KB.map((kb) => ({
                value: String(kb),
                label: `${PRESET_TEXT[kb] ?? kb} KB`,
              })),
            ]}
            .value=${preset}
            aria-label=${t('presets')}
            @pick=${this.onPickPreset}
          ></choice-picker>
        </div>

        <div class="setting">
          <label class="setting__label" id="formatLabel">${t('format')}</label>
          <choice-picker
            layout="box"
            .options=${FORMATS}
            .value=${this.settings.format}
            aria-label=${t('format')}
            @pick=${this.onPickFormat}
          ></choice-picker>
        </div>

        <button
          class="iconbtn iconbtn--reset"
          type="button"
          aria-label=${t('reset')}
          title=${t('reset')}
          @click=${() => this.settings.reset()}
        >
          ${icon('reset')}
        </button>

        <div class="settings__end">
          <button class="btn btn--ink" type="button" @click=${this.requestFiles}>
            ${icon('plus', 'icon')}
            <span>${t('add')}</span>
          </button>
        </div>
      </section>
    `
  }

  private get inputEl(): HTMLInputElement | null {
    return this.renderRoot.querySelector<HTMLInputElement>('.target__input')
  }

  private bind(): void {
    if (!this.offSettings && this.settings)
      this.offSettings = this.settings.subscribe(this.onSettingsChange)
    if (!this.offI18n && this.i18n) this.offI18n = this.i18n.subscribe(() => this.requestUpdate())
  }

  private onSettingsChange = (): void => {
    const input = this.inputEl
    if (!input || (this.renderRoot as ShadowRoot).activeElement !== input)
      this.text = this.settings.formatAmount()
    this.requestUpdate()
  }

  private onInput = (event: Event): void => {
    const input = event.target as HTMLInputElement
    this.text = input.value
    const value = Number.parseFloat(input.value)
    this.settings.setAmount(Number.isFinite(value) && value > 0 ? value : 0)
  }

  private onBlur = (): void => {
    this.settings.normalizeAmount()
    this.text = this.settings.formatAmount()
  }

  private onPickUnit = (event: CustomEvent<{ value: string }>): void => {
    this.settings.setUnit(event.detail.value as Unit)
  }

  private onPickFormat = (event: CustomEvent<{ value: string }>): void => {
    this.settings.setFormat(event.detail.value as Format)
  }

  private onPickPreset = (event: CustomEvent<{ value: string }>): void => {
    if (!event.detail.value) return
    this.settings.applyPreset(Number(event.detail.value))
  }

  private requestFiles = (): void => {
    this.dispatchEvent(new CustomEvent('add-request', { bubbles: true, composed: true }))
  }
}

customElements.define('settings-bar', SettingsBar)
