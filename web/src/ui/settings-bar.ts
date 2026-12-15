import { ContextConsumer } from '@lit/context'
import { css, html } from 'lit'
import { FORMATS } from '../core/formats'
import { PRESETS_KB } from '../core/settings'
import { strings } from '../i18n/strings'
import type { Format, Unit } from '../core/types'
import './choice-picker'
import type { PickerOption } from './choice-picker'
import { emit, type AppEvent } from './events'
import { settingsContext } from './context'
import { AppElement } from './element'
import { icon } from './icons'
import { controls, reset } from './styles'

const PRESET_TEXT: Record<number, string> = { 1024: '1 MB', 2048: '2 MB' }

const UNITS: PickerOption[] = [
  { value: 'KB', label: 'KB' },
  { value: 'MB', label: 'MB' },
]

const FORMAT_OPTIONS: PickerOption[] = [
  { value: 'keep', label: 'Auto' },
  ...FORMATS.map((format) => ({ value: format.mime, label: format.label })),
]

/** Target size, presets and output format — the Material You side panel. */
export class SettingsBar extends AppElement {
  static properties = {
    text: { state: true },
    focused: { state: true },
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
        flex-direction: column;
        gap: 22px;
        min-height: 100%;
        padding: 20px;
        border-radius: var(--shape-2xl);
        background: var(--surface-container-low);
      }

      .settings__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin: -4px -6px 0 4px;
      }

      .settings__title {
        margin: 0;
        color: var(--on-surface);
        font: var(--type-title-large);
        letter-spacing: -0.2px;
      }

      .setting {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
      }

      .setting__label {
        padding-left: 4px;
        color: var(--on-surface-variant);
        font: var(--type-label-large);
        letter-spacing: 0.1px;
      }

      /* The prominent target field: a large tonal text field. */
      .target {
        position: relative;
        display: flex;
        align-items: center;
        height: 92px;
        padding: 0 10px 0 20px;
        border-radius: 24px;
        background: var(--surface-container-lowest);
        box-shadow: inset 0 0 0 1px var(--outline-variant);
        transition: box-shadow 0.18s var(--ease-standard);
      }

      .target:hover {
        box-shadow: inset 0 0 0 1px var(--on-surface-variant);
      }

      .target:focus-within {
        box-shadow: inset 0 0 0 2px var(--primary);
      }

      .target__label {
        position: absolute;
        top: 15px;
        left: 21px;
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        letter-spacing: 0.4px;
        pointer-events: none;
        transition: color 0.18s var(--ease-standard);
      }

      .target:focus-within .target__label {
        color: var(--primary);
      }

      .target__input {
        flex: 1;
        width: 120px;
        min-width: 0;
        height: 100%;
        padding: 26px 8px 0 0;
        border: 0;
        background: none;
        color: var(--on-surface);
        font: 500 32px/40px var(--sans);
        letter-spacing: -0.5px;
        font-variant-numeric: tabular-nums;
        appearance: textfield;
        -moz-appearance: textfield;
      }

      .target__input:focus {
        outline: none;
      }

      .target__input::-webkit-outer-spin-button,
      .target__input::-webkit-inner-spin-button {
        margin: 0;
        -webkit-appearance: none;
      }

      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .chip {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 36px;
        padding: 0 13px;
        border: 1px solid var(--outline-variant);
        border-radius: var(--shape-sm);
        background: transparent;
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        cursor: pointer;
        overflow: hidden;
        isolation: isolate;
        transition:
          background 0.16s var(--ease-standard),
          border-color 0.16s var(--ease-standard),
          color 0.16s var(--ease-standard);
      }

      .chip::before {
        content: '';
        position: absolute;
        inset: 0;
        background: currentColor;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.14s var(--ease-standard);
      }

      .chip:hover::before {
        opacity: 0.08;
      }

      .chip[aria-pressed='true'] {
        border-color: transparent;
        background: var(--secondary-container);
        color: var(--on-secondary-container);
        padding-left: 9px;
      }

      .chip__icon {
        display: none;
        width: 16px;
        height: 16px;
      }

      .chip[aria-pressed='true'] .chip__icon {
        display: block;
      }

      /* the preset list box is not used in the side panel */
      choice-picker[layout='presets'] {
        display: none;
      }

      .setting--format choice-picker {
        width: 100%;
      }

      .settings__end {
        margin-top: auto;
        padding-top: 4px;
      }

      .btn--add {
        width: 100%;
        height: 56px;
        gap: 10px;
        border-radius: var(--shape-xl);
        background: var(--primary-container);
        color: var(--on-primary-container);
        font: var(--type-title-medium);
        letter-spacing: 0;
      }

      .btn--add .icon {
        width: 22px;
        height: 22px;
      }

      @media (max-width: 940px) {
        .settings {
          gap: 20px;
          min-height: 0;
          padding: 18px;
          border-radius: 24px;
        }

        .target {
          height: 84px;
        }

        .target__input {
          font: 500 28px/36px var(--sans);
          padding-top: 24px;
        }

        .target__label {
          top: 12px;
        }

        .settings__end {
          margin-top: 0;
        }
      }
    `,
  ]

  text = ''
  focused = false

  private settings = new ContextConsumer(this, { context: settingsContext, subscribe: true })

  render() {
    const settings = this.settings.value
    if (!settings) return html``

    const bytes = settings.bytes.get()
    const preset = settings.preset.get()

    return html`
      <section class="settings" aria-label=${strings.settings()}>
        <div class="settings__head">
          <h2 class="settings__title">${strings.settings()}</h2>
          <button
            class="iconbtn"
            type="button"
            aria-label=${strings.reset()}
            title=${strings.reset()}
            @click=${() => settings.reset()}
          >
            ${icon('reset')}
          </button>
        </div>

        <div class="setting setting--target">
          <div class="target">
            <label class="target__label" for="target">${strings.target()}</label>
            <input
              class="target__input"
              id="target"
              type="number"
              inputmode="decimal"
              min="1"
              max="500000"
              step="any"
              .value=${this.focused ? this.text : settings.amountText.get()}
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
                  ${icon('check', 'chip__icon')}
                  <span>${PRESET_TEXT[kb] ?? String(kb)}</span>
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
                label: PRESET_TEXT[kb] ?? `${kb} KB`,
              })),
            ]}
            .value=${preset}
            aria-label=${strings.presets()}
            @pick=${this.onPickPreset}
          ></choice-picker>
        </div>

        <div class="setting setting--format">
          <label class="setting__label" id="formatLabel">${strings.format()}</label>
          <choice-picker
            layout="box"
            .options=${FORMAT_OPTIONS}
            .value=${settings.format.get()}
            aria-label=${strings.format()}
            @pick=${this.onPickFormat}
          ></choice-picker>
        </div>

        <div class="settings__end">
          <button class="btn btn--add" type="button" @click=${this.requestFiles}>
            ${icon('plus', 'icon')}
            <span>${strings.add()}</span>
          </button>
        </div>
      </section>
    `
  }

  /* The field is the one thing that cannot just read a signal: while it has
     focus the text belongs to whoever is typing. */
  private onFocus = (): void => {
    this.text = this.settings.value?.amountText.get() ?? ''
    this.focused = true
  }

  private onInput = (event: Event): void => {
    const input = event.target as HTMLInputElement
    this.text = input.value
    const value = Number.parseFloat(input.value)
    this.settings.value?.setAmount(Number.isFinite(value) && value > 0 ? value : 0)
  }

  private onBlur = (): void => {
    this.focused = false
    this.settings.value?.normalizeAmount()
  }

  private onPickUnit = (event: AppEvent<'pick'>): void => {
    this.settings.value?.setUnit(event.detail.value as Unit)
  }

  private onPickFormat = (event: AppEvent<'pick'>): void => {
    this.settings.value?.setFormat(event.detail.value as Format)
  }

  private onPickPreset = (event: AppEvent<'pick'>): void => {
    if (!event.detail.value) return
    this.settings.value?.applyPreset(Number(event.detail.value))
  }

  private requestFiles = (): void => {
    emit(this, 'add-request', undefined)
  }
}

customElements.define('settings-bar', SettingsBar)
