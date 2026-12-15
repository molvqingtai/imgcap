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
        background: color-mix(in srgb, var(--scrim) 32%, transparent);
        backdrop-filter: blur(4px);
      }

      :host([active]) {
        display: grid;
        animation: veil-in 0.16s var(--ease-standard);
      }

      .dragveil__box {
        display: grid;
        justify-items: center;
        gap: 6px;
        padding: 52px 76px;
        border: 2px dashed var(--primary);
        border-radius: var(--shape-3xl);
        background: var(--surface-container-high);
        box-shadow: var(--elev-3);
        animation: box-in 0.26s var(--ease-emphasized);
      }

      .dragveil__icon {
        display: grid;
        place-items: center;
        width: 88px;
        height: 88px;
        margin-bottom: 12px;
        border-radius: var(--shape-2xl);
        background: var(--primary-container);
        color: var(--on-primary-container);
      }

      .dragveil__icon svg {
        width: 42px;
        height: 42px;
        stroke-width: 1.6;
      }

      .dragveil__box p {
        margin: 0;
        color: var(--on-surface);
        font: var(--type-headline-small);
        letter-spacing: -0.2px;
      }

      .dragveil__box p + span {
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        letter-spacing: 0.3px;
      }

      @keyframes veil-in {
        from {
          opacity: 0;
        }
      }

      @keyframes box-in {
        from {
          opacity: 0;
          transform: scale(0.94);
        }
      }
    `,
  ]

  active = false

  render() {
    return html`
      <div class="dragveil__box">
        <span class="dragveil__icon">${icon('image')}</span>
        <p>${strings.dragDrop()}</p>
        <span>${FORMAT_SUMMARY}</span>
      </div>
    `
  }
}

customElements.define('drag-veil', DragVeil)
