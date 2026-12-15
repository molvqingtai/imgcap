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
        min-height: 200px;
        color: var(--ink);
      }

      .drop__inner {
        display: grid;
        justify-items: center;
        gap: 2px;
        padding: 26px 30px;
        border-radius: var(--r-lg);
        text-align: center;
        cursor: pointer;
        transition: background 0.16s ease;
      }

      .drop__inner:hover {
        background: var(--surface-3);
      }

      .drop__icon {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        margin-bottom: 10px;
        border-radius: var(--r-md);
        background: var(--lime-soft);
        color: var(--lime-ink);
      }

      .drop__icon svg {
        width: 21px;
        height: 21px;
      }

      .drop__title {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
        letter-spacing: -0.015em;
      }

      .drop__sub {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--muted);
      }

      kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 19px;
        height: 19px;
        padding: 0 4px;
        border: 1px solid var(--line-2);
        border-bottom-width: 2px;
        border-radius: 4px;
        background: var(--surface);
        font: 500 11px/1 var(--mono);
        color: var(--ink-2);
        vertical-align: middle;
      }

      .drop__sub kbd {
        width: 20px;
        padding: 0;
      }

      .drop__sub kbd + kbd {
        margin-left: 3px;
      }

      .drop__sub kbd svg {
        width: 12px;
        height: 12px;
      }

      .drop__formats {
        margin: 14px 0 0;
        font: 400 11px/1 var(--mono);
        letter-spacing: 0.04em;
        color: var(--ink-2);
      }

      .drop__formats span {
        color: var(--line-2);
      }

      .drop__formats span + * {
        color: var(--muted);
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
