import { LitElement, css, html } from 'lit'
import { emit } from './events'
import { icon } from './icons'
import { reset } from './styles'

export interface PickerOption {
  value: string
  label: string
  short?: string
}

type Layout = 'plain' | 'box' | 'unit' | 'presets'

/** Only one list box is open at a time. */
let openPicker: ChoicePicker | null = null

/* Every choice on the page is the same little list box: a button that shows the
   current value, a menu that spells the options out, and nothing native. */
export class ChoicePicker extends LitElement {
  static properties = {
    options: { type: Array },
    value: { type: String },
    ariaLabel: { attribute: 'aria-label', type: String },
    layout: { type: String },
    open: { state: true },
  }

  static styles = [
    reset,
    css`
      :host {
        position: relative;
        display: flex;
        align-items: center;
      }

      .pick__btn {
        display: flex;
        align-items: center;
        gap: 3px;
        height: 28px;
        padding: 0 5px 0 8px;
        border: 1px solid transparent;
        border-radius: var(--r-md);
        background: transparent;
        color: var(--ink-2);
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.06em;
        cursor: pointer;
        touch-action: manipulation;
      }

      .pick__btn:hover,
      .pick__btn[aria-expanded='true'] {
        border-color: var(--line-2);
        background: var(--surface-3);
      }

      .pick__chevron {
        width: 13px;
        height: 13px;
        transition: transform 0.16s ease;
      }

      .pick__btn[aria-expanded='true'] .pick__chevron {
        transform: rotate(180deg);
      }

      .pick__menu {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        z-index: 30;
        min-width: 148px;
        margin: 0;
        padding: 4px;
        list-style: none;
        background: var(--surface);
        border: 1px solid var(--line-2);
        border-radius: 10px;
        box-shadow: 0 14px 30px rgba(17, 21, 19, 0.12);
      }

      :host([layout='plain']) .pick__menu {
        width: max-content;
        max-height: calc(100dvh - var(--bar-h) - env(safe-area-inset-top) - 16px);
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .pick__menu[hidden] {
        display: none;
      }

      .pick__opt {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 7px 8px;
        border-radius: 6px;
        color: var(--ink-2);
        font-size: 13px;
        white-space: nowrap;
        cursor: pointer;
      }

      .pick__opt:hover,
      .pick__opt:focus-visible {
        background: var(--surface-3);
        outline: none;
      }

      .pick__opt[aria-selected='true'] {
        color: var(--ink);
        font-weight: 600;
      }

      .pick__opt svg {
        width: 14px;
        height: 14px;
        color: var(--green);
        opacity: 0;
      }

      .pick__opt[aria-selected='true'] svg {
        opacity: 1;
      }

      /* boxed variant: the format and preset controls */
      :host([layout='box']) {
        width: var(--pick-width, 92px);
      }

      :host([layout='presets']) {
        width: var(--pick-width, 96px);
      }

      :host([layout='box']) .pick__btn,
      :host([layout='presets']) .pick__btn {
        width: 100%;
        height: var(--pick-height, 30px);
        padding: 0 6px 0 9px;
        border-color: var(--line-2);
        border-radius: var(--r-sm);
        background: var(--surface);
        color: var(--ink);
        font-size: 12.5px;
        font-weight: 500;
        letter-spacing: 0;
        justify-content: space-between;
      }

      :host([layout='box']) .pick__btn:hover,
      :host([layout='box']) .pick__btn[aria-expanded='true'],
      :host([layout='presets']) .pick__btn:hover,
      :host([layout='presets']) .pick__btn[aria-expanded='true'] {
        border-color: var(--line-2);
        background: var(--surface-3);
      }

      :host([layout='box']) .pick__chevron,
      :host([layout='presets']) .pick__chevron {
        width: 14px;
        height: 14px;
        color: var(--muted);
      }

      /* unit variant: sits inside the target field */
      :host([layout='unit']) {
        width: 38px;
        height: 100%;
      }

      :host([layout='unit']) .pick__btn {
        width: 100%;
        height: 100%;
        gap: 2px;
        padding: 0 3px 0 6px;
        border: 0;
        border-left: 1px solid var(--line);
        border-radius: 0 calc(var(--r-sm) - 1px) calc(var(--r-sm) - 1px) 0;
        background: var(--surface-2);
        color: var(--ink-2);
        font: 500 11px/1 var(--mono);
        letter-spacing: 0.04em;
      }

      :host([layout='unit']) .pick__btn:hover,
      :host([layout='unit']) .pick__btn[aria-expanded='true'] {
        background: var(--surface-3);
      }

      :host([layout='unit']) .pick__chevron {
        width: 11px;
        height: 11px;
        color: var(--muted);
      }

      :host([layout='unit']) .pick__menu {
        left: 0;
        right: auto;
        min-width: 96px;
      }
    `,
  ]

  options: PickerOption[] = []
  value = ''
  ariaLabel = ''
  layout: Layout = 'plain'
  open = false

  connectedCallback(): void {
    super.connectedCallback()
    document.addEventListener('click', this.onDocumentClick)
    this.addEventListener('focusout', this.onFocusOut)
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this.onDocumentClick)
    this.removeEventListener('focusout', this.onFocusOut)
    if (openPicker === this) openPicker = null
    super.disconnectedCallback()
  }

  render() {
    const current = this.options.find((option) => option.value === this.value) ?? this.options[0]

    return html`
      <button
        class="pick__btn"
        type="button"
        aria-haspopup="listbox"
        aria-expanded=${String(this.open)}
        aria-label=${this.ariaLabel}
        @click=${this.toggle}
        @keydown=${this.onButtonKey}
      >
        <span>${current?.short ?? current?.label ?? ''}</span>
        <svg class="pick__chevron" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M7 10l5 5 5-5" />
        </svg>
      </button>
      <ul
        class="pick__menu"
        role="listbox"
        aria-label=${this.ariaLabel}
        ?hidden=${!this.open}
        @click=${this.onMenuClick}
        @keydown=${this.onMenuKey}
      >
        ${this.options.map(
          (option) => html`
            <li
              class="pick__opt"
              role="option"
              data-value=${option.value}
              aria-selected=${String(option.value === this.value)}
              tabindex="-1"
            >
              <span>${option.label}</span>
              ${icon('check')}
            </li>
          `,
        )}
      </ul>
    `
  }

  private toggle = (): void => {
    if (this.open) this.close()
    else this.show()
  }

  private show(): void {
    if (openPicker && openPicker !== this) openPicker.close()
    if (!this.open) {
      this.open = true
      openPicker = this
    }
    void this.updateComplete.then(() => this.focusCurrent())
  }

  private close(focusButton = false): void {
    if (!this.open) return
    this.open = false
    if (openPicker === this) openPicker = null
    if (focusButton) this.button?.focus()
  }

  private get button(): HTMLButtonElement | null {
    return this.renderRoot.querySelector<HTMLButtonElement>('.pick__btn')
  }

  private get items(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('.pick__opt')]
  }

  private focusCurrent(): void {
    const options = this.items
    const current = options.find((option) => option.getAttribute('aria-selected') === 'true')
    ;(current ?? options[0])?.focus()
  }

  private choose(value: string): void {
    this.close(true)
    if (value === this.value) return
    emit(this, 'pick', { value })
  }

  private onButtonKey = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      this.show()
    } else if (event.key === 'Escape') {
      this.close()
    }
  }

  private onMenuClick = (event: Event): void => {
    const option = (event.target as HTMLElement).closest<HTMLElement>('[data-value]')
    if (option) this.choose(option.dataset.value ?? '')
  }

  private onMenuKey = (event: KeyboardEvent): void => {
    const options = this.items
    const at = options.indexOf((this.renderRoot as ShadowRoot).activeElement as HTMLElement)

    if (event.key === 'Escape') {
      event.preventDefault()
      this.close(true)
    } else if (event.key === 'Tab') {
      this.close()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      options[(at + step + options.length) % options.length]?.focus()
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (at >= 0) this.choose(options[at].dataset.value ?? '')
    }
  }

  private onDocumentClick = (event: Event): void => {
    if (!this.open) return
    if (event.composedPath().includes(this)) return
    this.close()
  }

  private onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null
    if (next && this.renderRoot.contains(next)) return
    this.close()
  }
}

customElements.define('choice-picker', ChoicePicker)
