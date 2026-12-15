import '@m3e/web/button'
import '@m3e/web/chips'
import '@m3e/web/form-field'
import '@m3e/web/icon-button'
import '@m3e/web/option'
import '@m3e/web/select'
import { ContextConsumer } from '@lit/context'
import { css, html } from 'lit'
import { FORMATS } from '../core/formats'
import { PRESETS_KB } from '../core/settings'
import { strings } from '../i18n/strings'
import type { Format, Unit } from '../core/types'
import { emit } from './events'
import { settingsContext } from './context'
import { AppElement } from './element'
import { icon, iconIn } from './icons'
import { reset } from './styles'

const PRESET_TEXT: Record<number, string> = { 1024: '1 MB', 2048: '2 MB' }

/** Target size, presets and output format — one M3 toolbar above the queue. */
export class SettingsBar extends AppElement {
  static properties = {
    text: { state: true },
    focused: { state: true },
  }

  static styles = [
    reset,
    css`
      :host {
        display: block;
      }

      .settings {
        display: grid;
        grid-template-columns: 200px minmax(0, 1fr) 152px auto;
        grid-template-areas: 'target presets format actions';
        align-items: center;
        gap: 12px 16px;
        width: min(var(--shell), 100% - 32px);
        margin: 16px auto 0;
        padding: 12px 16px;
        border: 1px solid color-mix(in srgb, var(--outline-variant) 55%, transparent);
        border-radius: var(--shape-2xl);
        background: var(--surface-container-low);
      }

      m3e-form-field {
        --m3e-form-field-width: 100%;
        min-width: 0;
      }

      .field--target {
        grid-area: target;
      }

      .field--format {
        grid-area: format;
      }

      .target__input {
        font: 500 15px/24px var(--mono);
        font-variant-numeric: tabular-nums;
      }

      .unit {
        width: 68px;
        --m3e-select-icon-size: 20px;
        --m3e-form-field-font-size: 14px;
      }

      .presets {
        grid-area: presets;
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .presets__label {
        flex: none;
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        white-space: nowrap;
      }

      m3e-filter-chip-set {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      m3e-filter-chip {
        --m3e-chip-container-height: 32px;
      }

      .actions {
        grid-area: actions;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 4px;
      }

      @media (max-width: 1080px) {
        .settings {
          grid-template-columns: minmax(0, 1fr) 152px auto;
          grid-template-areas:
            'target format actions'
            'presets presets presets';
        }
      }

      @media (max-width: 780px) {
        .settings {
          width: min(var(--shell), 100% - 20px);
          margin-top: 12px;
          padding: 12px;
          gap: 10px 12px;
        }
      }

      @media (max-width: 640px) {
        .settings {
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          grid-template-areas:
            'target format'
            'presets presets'
            'actions actions';
        }

        .presets__label {
          display: none;
        }

        .actions {
          justify-content: stretch;
        }

        .actions m3e-button {
          flex: 1;
        }

        m3e-filter-chip-set {
          gap: 6px;
        }

        m3e-filter-chip {
          --m3e-chip-padding-start: 10px;
          --m3e-chip-padding-end: 10px;
          --m3e-chip-with-icon-padding-start: 6px;
          --m3e-chip-spacing: 4px;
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
    const unit = settings.unit.get()
    const format = settings.format.get()

    return html`
      <section class="settings" aria-label=${strings.settings()}>
        <m3e-form-field class="field--target" variant="outlined" hide-subscript="always">
          <label slot="label" for="target">${strings.target()}</label>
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
          <m3e-select
            slot="suffix"
            class="unit"
            hide-selection-indicator
            .value=${unit}
            aria-label=${strings.unit()}
            @change=${this.onUnitChange}
          >
            <m3e-option value="KB">KB</m3e-option>
            <m3e-option value="MB">MB</m3e-option>
          </m3e-select>
        </m3e-form-field>

        <div class="presets">
          <span class="presets__label" id="presets-label">${strings.presets()}</span>
          <m3e-filter-chip-set aria-labelledby="presets-label" hide-selection-indicator>
            ${PRESETS_KB.map((kb) => {
              const selected = bytes === kb * 1024
              return html`
                <m3e-filter-chip
                  value=${String(kb)}
                  .selected=${selected}
                  @change=${() => settings.applyPreset(kb)}
                >
                  ${selected ? iconIn('check', 'icon') : ''} ${PRESET_TEXT[kb] ?? String(kb)}
                </m3e-filter-chip>
              `
            })}
          </m3e-filter-chip-set>
        </div>

        <m3e-form-field class="field--format" variant="outlined" hide-subscript="always">
          <label slot="label" for="format">${strings.format()}</label>
          <m3e-select
            id="format"
            hide-selection-indicator
            .value=${format}
            @change=${this.onFormatChange}
          >
            <m3e-option value="keep">Auto</m3e-option>
            ${FORMATS.map((item) => html`<m3e-option value=${item.mime}>${item.label}</m3e-option>`)}
          </m3e-select>
        </m3e-form-field>

        <div class="actions">
          <m3e-icon-button
            aria-label=${strings.reset()}
            title=${strings.reset()}
            @click=${() => settings.reset()}
          >
            ${icon('reset')}
          </m3e-icon-button>
          <m3e-button variant="filled" @click=${this.requestFiles}>
            ${iconIn('plus', 'icon')}
            <span>${strings.add()}</span>
          </m3e-button>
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

  private onUnitChange = (event: Event): void => {
    const value = (
      event.currentTarget as HTMLElement & { value?: string | readonly string[] | null }
    ).value
    if (value === 'KB' || value === 'MB') this.settings.value?.setUnit(value as Unit)
  }

  private onFormatChange = (event: Event): void => {
    const value = (
      event.currentTarget as HTMLElement & { value?: string | readonly string[] | null }
    ).value
    if (typeof value === 'string') this.settings.value?.setFormat(value as Format)
  }

  private requestFiles = (): void => {
    emit(this, 'add-request', undefined)
  }
}

customElements.define('settings-bar', SettingsBar)
