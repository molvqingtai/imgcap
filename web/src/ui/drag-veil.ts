import { css, html } from 'lit'
import { FORMAT_SUMMARY } from '../core/formats'
import { strings } from '../i18n/strings'
import { AppElement } from './element'
import { icon } from './icons'
import { reset } from './styles'

/** Shown while files are held over the window. */
export class DragVeil extends AppElement {
  static properties = {
    active: { type: Boolean, reflect: true },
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

  render() {
    return html`
      <div class="dragveil__box">
        ${icon('image')}
        <p>${strings.dragDrop()}</p>
        <span>${FORMAT_SUMMARY}</span>
      </div>
    `
  }
}

customElements.define('drag-veil', DragVeil)
