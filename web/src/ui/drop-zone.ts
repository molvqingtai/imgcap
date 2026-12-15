import { css, html } from 'lit'
import { FORMAT_SUMMARY } from '../core/formats'
import { strings } from '../i18n/strings'
import { AppElement } from './element'
import { emit } from './events'
import { icon } from './icons'
import { controls, reset } from './styles'

/** The empty state is the drop target: the whole panel takes files. */
export class DropZone extends AppElement {
  static styles = [
    reset,
    controls,
    css`
      :host {
        position: relative;
        display: grid;
        place-items: center;
        flex: 1;
        min-height: 260px;
        padding: 24px;
        color: var(--on-surface);
      }

      .drop__inner {
        display: grid;
        justify-items: center;
        max-width: 540px;
        padding: 40px 44px;
        border-radius: var(--shape-3xl);
        text-align: center;
        cursor: pointer;
        transition: background 0.2s var(--ease-standard);
      }

      .drop__inner:hover {
        background: var(--surface-container-high);
      }

      .drop__icon {
        display: grid;
        place-items: center;
        width: 96px;
        height: 96px;
        margin-bottom: 22px;
        border-radius: var(--shape-2xl);
        background: var(--primary-container);
        color: var(--on-primary-container);
        transition:
          border-radius 0.3s var(--ease-emphasized),
          transform 0.3s var(--ease-emphasized);
      }

      .drop__inner:hover .drop__icon {
        border-radius: 50%;
        transform: scale(1.04);
      }

      .drop__icon svg {
        width: 44px;
        height: 44px;
        stroke-width: 1.6;
      }

      .drop__title {
        margin: 0;
        color: var(--on-surface);
        font: var(--type-headline-small);
        letter-spacing: -0.2px;
      }

      .drop__sub {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 4px;
        margin: 10px 0 0;
        color: var(--on-surface-variant);
        font: var(--type-body-medium);
      }

      .drop__sub .linkbtn {
        font: var(--type-label-large);
        color: var(--primary);
      }

      kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 26px;
        height: 26px;
        padding: 0 6px;
        border: 1px solid var(--outline-variant);
        border-radius: 7px;
        background: var(--surface-container-lowest);
        font: 500 11px/1 var(--mono);
        color: var(--on-surface-variant);
        vertical-align: middle;
      }

      .drop__sub kbd {
        width: 28px;
        padding: 0;
      }

      .drop__sub kbd + kbd {
        margin-left: 2px;
      }

      .drop__sub kbd svg {
        width: 13px;
        height: 13px;
      }

      .drop__formats {
        margin: 22px 0 0;
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        letter-spacing: 0.3px;
      }

      .drop__formats span {
        margin-left: 4px;
        color: var(--on-surface-variant);
        opacity: 0.72;
      }
    `,
  ]

  render() {
    return html`
      <div
        class="drop__inner"
        id="drop"
        role="button"
        tabindex="0"
        aria-label=${strings.dropAria()}
        @click=${this.requestFiles}
        @keydown=${this.onKey}
      >
        <span class="drop__icon" aria-hidden="true">${icon('image')}</span>
        <p class="drop__title">${strings.dropTitle()}</p>
        <p class="drop__sub">
          <span class="linkbtn">${strings.dropBrowse()}</span
          ><span class="sep" aria-hidden="true">/</span><span>${strings.dropPaste()}</span>
          <kbd>${icon('command')}</kbd><kbd>V</kbd>
        </p>
        <p class="drop__formats">${FORMAT_SUMMARY} <span>${strings.upTo()}</span></p>
      </div>
    `
  }

  focusPicker(): void {
    this.renderRoot.querySelector<HTMLElement>('.drop__inner')?.focus()
  }

  private requestFiles = (): void => {
    emit(this, 'add-request', undefined)
  }

  private onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      this.requestFiles()
    }
  }
}

customElements.define('drop-zone', DropZone)
