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
        position: relative;
        display: flex;
        align-items: center;
        gap: 2px;
        height: 40px;
        padding: 0 4px 0 12px;
        border: 0;
        border-radius: var(--shape-full);
        background: transparent;
        color: var(--on-surface-variant);
        font: var(--type-label-large);
        letter-spacing: 0.2px;
        cursor: pointer;
        touch-action: manipulation;
        overflow: hidden;
        isolation: isolate;
        transition:
          background 0.16s var(--ease-standard),
          color 0.16s var(--ease-standard),
          box-shadow 0.16s var(--ease-standard);
      }

      .pick__btn::before {
        content: '';
        position: absolute;
        inset: 0;
        background: currentColor;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.14s var(--ease-standard);
      }

      .pick__btn:hover::before,
      .pick__btn:focus-visible::before {
        opacity: 0.08;
      }

      .pick__btn[aria-expanded='true'] {
        background: var(--surface-container-high);
        color: var(--on-surface);
      }

      .pick__chevron {
        width: 18px;
        height: 18px;
        flex: none;
        transition: transform 0.25s var(--ease-emphasized);
      }

      .pick__btn[aria-expanded='true'] .pick__chevron {
        transform: rotate(180deg);
      }

      .pick__menu {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        z-index: 30;
        min-width: 160px;
        margin: 0;
        padding: 8px;
        list-style: none;
        background: var(--surface-container);
        border-radius: var(--shape-md);
        box-shadow: var(--elev-2);
        transform-origin: top right;
        animation: menu-in 0.18s var(--ease-emphasized);
      }

      .pick__menu[hidden] {
        display: none;
      }

      @keyframes menu-in {
        from {
          opacity: 0;
          transform: scale(0.92) translateY(-4px);
        }
      }

      .pick__opt {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: 44px;
        padding: 0 12px;
        border-radius: var(--shape-sm);
        color: var(--on-surface);
        font: var(--type-body-medium);
        white-space: nowrap;
        cursor: pointer;
        transition: background 0.14s var(--ease-standard);
      }

      .pick__opt:hover,
      .pick__opt:focus-visible {
        background: color-mix(in srgb, var(--on-surface) 8%, transparent);
        outline: none;
      }

      .pick__opt[aria-selected='true'] {
        background: var(--secondary-container);
        color: var(--on-secondary-container);
        font-weight: 500;
      }

      .pick__opt svg {
        width: 18px;
        height: 18px;
        color: var(--on-secondary-container);
        opacity: 0;
      }

      .pick__opt[aria-selected='true'] svg {
        opacity: 1;
      }

      /* boxed variant: the format select in the settings panel */
      :host([layout='box']),
      :host([layout='presets']) {
        display: block;
        width: 100%;
      }

      :host([layout='box']) .pick__btn,
      :host([layout='presets']) .pick__btn {
        width: 100%;
        height: 56px;
        justify-content: space-between;
        gap: 8px;
        padding: 0 14px 0 16px;
        border-radius: var(--shape-lg);
        background: transparent;
        box-shadow: inset 0 0 0 1px var(--outline-variant);
        color: var(--on-surface);
        font: var(--type-title-medium);
        letter-spacing: 0;
      }

      :host([layout='box']) .pick__btn::before,
      :host([layout='presets']) .pick__btn::before {
        display: none;
      }

      :host([layout='box']) .pick__btn:hover,
      :host([layout='presets']) .pick__btn:hover {
        box-shadow: inset 0 0 0 1px var(--on-surface-variant);
      }

      :host([layout='box']) .pick__btn[aria-expanded='true'],
      :host([layout='presets']) .pick__btn[aria-expanded='true'] {
        background: transparent;
        color: var(--primary);
        box-shadow: inset 0 0 0 2px var(--primary);
      }

      :host([layout='box']) .pick__chevron,
      :host([layout='presets']) .pick__chevron {
        width: 20px;
        height: 20px;
        color: currentColor;
      }

      :host([layout='box']) .pick__menu,
      :host([layout='presets']) .pick__menu {
        left: 0;
        right: 0;
        min-width: 0;
        transform-origin: top center;
      }

      /* unit variant: the tonal pill inside the large target field */
      :host([layout='unit']) {
        height: 100%;
      }

      :host([layout='unit']) .pick__btn {
        height: 40px;
        gap: 0;
        padding: 0 6px 0 14px;
        border-radius: var(--shape-full);
        background: var(--surface-container-high);
        color: var(--on-surface-variant);
        font: var(--type-label-large);
        letter-spacing: 0.2px;
      }

      :host([layout='unit']) .pick__btn:hover {
        background: var(--surface-container-highest);
      }

      :host([layout='unit']) .pick__btn::before {
        display: none;
      }

      :host([layout='unit']) .pick__btn[aria-expanded='true'] {
        background: var(--secondary-container);
        color: var(--on-secondary-container);
      }

      :host([layout='unit']) .pick__chevron {
        width: 18px;
        height: 18px;
      }

      :host([layout='unit']) .pick__menu {
        left: auto;
        right: 0;
        min-width: 108px;
        transform-origin: top right;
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
