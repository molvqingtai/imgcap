import { ContextConsumer } from '@lit/context'
import { css, html } from 'lit'
import { PRESETS_KB } from '../core/settings'
import { strings } from '../core/strings'
import type { Format, Unit } from '../core/types'
import './choice-picker'
import type { PickerOption } from './choice-picker'
import { settingsContext } from './context'
import { AppElement } from './element'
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
export class SettingsBar extends AppElement {
  static properties = {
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

  text = ''

  private settings = new ContextConsumer(this, { context: settingsContext, subscribe: true })

  /* The field is the one thing that cannot read its value from a signal: while
     it is focused the user is typing, so the text stays theirs. */
  private seeded = false

  willUpdate(): void {
    const settings = this.settings.value
    if (!this.seeded && settings) {
      this.seeded = true
      this.text = settings.amountText.get()
    }
  }

  render() {
    const settings = this.settings.value
    if (!settings) return html``

    const bytes = settings.bytes.get()
    const preset = settings.preset.get()

    return html`
      <section class="settings" aria-label=${strings.settings()}>
        <div class="setting">
          <label class="setting__label" for="target">${strings.target()}</label>
          <div class="target">
            <input
              class="target__input"
              id="target"
              type="number"
              inputmode="decimal"
              min="1"
              max="500000"
              step="any"
              .value=${this.inputFocused ? this.text : settings.amountText.get()}
              @input=${this.onInput}
              @focus=${this.onFocus}
              @blur=${this.onBlur}
            />
            <choice-picker
              layout="unit"
              .options=${UNITS}
              .value=${settings.unit.get()}
              aria-label=${strings.unit()}
              @pick=${this.onPickUnit}
            ></choice-picker>
          </div>
        </div>

        <div class="setting setting--presets">
          <span class="setting__label" id="presetsLabel">${strings.presets()}</span>
          <div class="chips" role="group" aria-labelledby="presetsLabel">
            ${PRESETS_KB.map(
              (kb) => html`
                <button
                  class="chip"
                  type="button"
                  aria-pressed=${String(bytes === kb * 1024)}
                  @click=${() => settings.applyPreset(kb)}
                >
                  ${PRESET_TEXT[kb] ?? String(kb)}
                </button>
              `,
            )}
          </div>
          <choice-picker
            layout="presets"
            .options=${[
              { value: '', label: strings.presetNone() },
              ...PRESETS_KB.map((kb) => ({
                value: String(kb),
                label: `${PRESET_TEXT[kb] ?? kb} KB`,
              })),
            ]}
            .value=${preset}
            aria-label=${strings.presets()}
            @pick=${this.onPickPreset}
          ></choice-picker>
        </div>

        <div class="setting">
          <label class="setting__label" id="formatLabel">${strings.format()}</label>
          <choice-picker
            layout="box"
            .options=${FORMATS}
            .value=${settings.format.get()}
            aria-label=${strings.format()}
            @pick=${this.onPickFormat}
          ></choice-picker>
        </div>

        <button
          class="iconbtn iconbtn--reset"
          type="button"
          aria-label=${strings.reset()}
          title=${strings.reset()}
          @click=${() => settings.reset()}
        >
          ${icon('reset')}
        </button>

        <div class="settings__end">
          <button class="btn btn--ink" type="button" @click=${this.requestFiles}>
            ${icon('plus', 'icon')}
            <span>${strings.add()}</span>
          </button>
        </div>
      </section>
    `
  }

  private inputFocused = false

  private onFocus = (): void => {
    this.inputFocused = true
  }

  private onInput = (event: Event): void => {
    const input = event.target as HTMLInputElement
    this.text = input.value
    const value = Number.parseFloat(input.value)
    this.settings.value?.setAmount(Number.isFinite(value) && value > 0 ? value : 0)
  }

  private onBlur = (): void => {
    this.inputFocused = false
    const settings = this.settings.value
    if (!settings) return
    settings.normalizeAmount()
    this.text = settings.amountText.get()
    this.requestUpdate()
  }

  private onPickUnit = (event: CustomEvent<{ value: string }>): void => {
    this.settings.value?.setUnit(event.detail.value as Unit)
  }

  private onPickFormat = (event: CustomEvent<{ value: string }>): void => {
    this.settings.value?.setFormat(event.detail.value as Format)
  }

  private onPickPreset = (event: CustomEvent<{ value: string }>): void => {
    if (!event.detail.value) return
    this.settings.value?.applyPreset(Number(event.detail.value))
  }

  private requestFiles = (): void => {
    this.dispatchEvent(new CustomEvent('add-request', { bubbles: true, composed: true }))
  }
}

customElements.define('settings-bar', SettingsBar)
