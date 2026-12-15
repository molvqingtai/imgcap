import '@m3e/web/form-field'
import '@m3e/web/icon-button'
import '@m3e/web/option'
import '@m3e/web/segmented-button'
import '@m3e/web/select'
import { ContextConsumer } from '@lit/context'
import { css, html } from 'lit'
import { FORMATS } from '../core/formats'
import { PRESETS_KB } from '../core/settings'
import { strings } from '../i18n/strings'
import type { Format, Unit } from '../core/types'
import { settingsContext } from './context'
import { AppElement } from './element'
import { icon } from './icons'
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
        grid-template-columns: 240px auto 152px minmax(16px, 1fr) 1px auto;
        grid-template-areas: 'target presets format . rule action';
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
        width: 64px;
        --m3e-select-icon-size: 20px;
        --m3e-form-field-font-size: 14px;
      }

      .presets {
        grid-area: presets;
        display: block;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
      }

      .presets::-webkit-scrollbar {
        display: none;
      }

      .presets__control {
        --m3e-segmented-button-height: 32px;
        --m3e-segmented-button-font-size: 13px;
        --m3e-segmented-button-padding-start: 12px;
        --m3e-segmented-button-padding-end: 12px;
        --m3e-segmented-button-outline-color: color-mix(
          in srgb,
          var(--outline-variant) 78%,
          transparent
        );
        --m3e-segmented-button-selected-container-color: var(--secondary-container);
        --m3e-segmented-button-selected-label-text-color: var(--on-secondary-container);
        display: inline-flex;
        flex: none;
      }

      .rule {
        grid-area: rule;
        justify-self: center;
        width: 1px;
        height: 32px;
        background: color-mix(in srgb, var(--outline-variant) 65%, transparent);
      }

      .actions {
        grid-area: action;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 4px;
      }

      @media (max-width: 900px) {
        .settings {
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
          grid-template-areas:
            'target format action'
            'presets presets presets';
        }

        .rule {
          display: none;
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
          display: flex;
          flex-wrap: wrap;
        }

        .field--target {
          order: 1;
          flex: 1 1 52%;
        }

        .field--format {
          order: 2;
          flex: 1 1 38%;
        }

        .presets {
          order: 3;
          flex: 1 1 calc(100% - 52px);
        }

        .actions {
          order: 4;
          flex: 0 0 auto;
        }
      }

      @media (max-width: 360px) {
        .unit {
          width: 56px;
        }

        .presets__control {
          --m3e-segmented-button-padding-start: 7px;
          --m3e-segmented-button-padding-end: 7px;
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
          <m3e-segmented-button
            class="presets__control"
            hide-selection-indicator
            aria-label=${strings.presets()}
            @change=${this.onPresetChange}
          >
            ${PRESETS_KB.map(
              (kb) => html`
                <m3e-button-segment value=${String(kb)} .checked=${bytes === kb * 1024}
                  >${PRESET_TEXT[kb] ?? String(kb)}</m3e-button-segment
                >
              `,
            )}
          </m3e-segmented-button>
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

        <span class="rule" aria-hidden="true"></span>
        <div class="actions">
          <m3e-icon-button
            aria-label=${strings.reset()}
            title=${strings.reset()}
            @click=${() => settings.reset()}
          >
            ${icon('reset')}
          </m3e-icon-button>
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

  private onPresetChange = (event: Event): void => {
    const value = (
      event.currentTarget as HTMLElement & { value?: string | readonly string[] | null }
    ).value
    if (typeof value !== 'string') return
    const kb = Number.parseInt(value, 10)
    if (Number.isFinite(kb)) this.settings.value?.applyPreset(kb)
  }
}

customElements.define('settings-bar', SettingsBar)
