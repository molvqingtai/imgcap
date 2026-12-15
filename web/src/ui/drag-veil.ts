import { LitElement, css, html } from 'lit'
import type { I18n } from '../core/i18n'
import { icon } from './icons'
import { reset } from './styles'

/** Shown while files are held over the window. */
export class DragVeil extends LitElement {
  static properties = {
    active: { type: Boolean, reflect: true },
    i18n: { attribute: false },
  }

  static styles = [
    reset,
    css`
      :host {
        position: fixed;
        inset: 0;
        z-index: 70;
        display: none;
        place-items: center;
        background: rgb(244 246 242 / 45%);
      }

      :host([active]) {
        display: grid;
      }

      .dragveil__box {
        display: grid;
        justify-items: center;
        gap: 6px;
        padding: 52px 76px;
        border: 2px dashed var(--lime-2);
        border-radius: 18px;
        background: var(--surface);
        box-shadow: var(--shadow-2);
      }

      .dragveil__box svg {
        width: 26px;
        height: 26px;
        color: var(--lime-ink);
      }

      .dragveil__box p {
        margin: 2px 0 0;
        font-size: 15px;
        font-weight: 600;
        letter-spacing: -0.015em;
      }

      .dragveil__box span {
        font: 400 11px/1 var(--mono);
        color: var(--muted);
      }
    `,
  ]

  active = false
  i18n!: I18n

  private off?: () => void

  connectedCallback(): void {
    super.connectedCallback()
    this.bind()
  }

  disconnectedCallback(): void {
    this.off?.()
    this.off = undefined
    super.disconnectedCallback()
  }

  willUpdate(): void {
    this.bind()
  }

  render() {
    return html`
      <div class="dragveil__box">
        ${icon('image')}
        <p>${this.i18n?.t('dragDrop') ?? ''}</p>
        <span>JPG · PNG · WebP · AVIF</span>
      </div>
    `
  }

  private bind(): void {
    if (this.off || !this.i18n) return
    this.off = this.i18n.subscribe(() => this.requestUpdate())
  }
}

customElements.define('drag-veil', DragVeil)
