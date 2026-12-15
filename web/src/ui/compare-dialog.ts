import '@m3e/web/button'
import '@m3e/web/dialog'
import { ContextConsumer } from '@lit/context'
import { css, html, nothing } from 'lit'
import { formatBytes } from '../core/format'
import { strings } from '../i18n/strings'
import type { Item } from '../core/types'
import { queueContext } from './context'
import { AppElement } from './element'
import { iconIn } from './icons'
import { deltaOf, isResized, typeLabel } from './item-view'
import { reset } from './styles'

interface M3eDialog extends HTMLElement {
  show(): Promise<void>
  hide(): Promise<void>
}

interface Stat {
  label: string
  value: string
  tone?: string
}

/** Before and after, dragged across the same picture. */
export class CompareDialog extends AppElement {
  static properties = {
    item: { state: true },
    pos: { state: true },
  }

  static styles = [
    reset,
    css`
      .modal {
        --m3e-dialog-shape: var(--shape-2xl);
        --m3e-dialog-container-color: var(--surface-container-high);
        --m3e-dialog-color: var(--on-surface);
        --m3e-dialog-min-width: 0px;
        --m3e-dialog-max-width: min(940px, calc(100vw - 32px));
        --m3e-dialog-max-height: min(780px, calc(100svh - 32px));
        --m3e-dialog-scrim-color: var(--scrim, #000000);
        --m3e-dialog-scrim-opacity: 34%;
        --m3e-dialog-header-color: var(--on-surface);
      }

      .modal__title {
        min-width: 0;
        flex: 1;
      }

      .modal__title h2 {
        margin: 0;
        overflow: hidden;
        color: var(--on-surface);
        font: var(--type-title-large);
        letter-spacing: -0.2px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .modal__sub {
        margin: 4px 0 0;
        color: var(--on-surface-variant);
        font: var(--type-body-medium);
      }

      .modal__body {
        display: grid;
        gap: 16px;
        width: min(860px, calc(100vw - 80px));
      }

      .cmp {
        --pos: 50%;
        position: relative;
        flex: 0 1 auto;
        height: clamp(220px, 50svh, 460px);
        margin: 0;
        border-radius: var(--shape-lg);
        background: repeating-conic-gradient(
            var(--surface-container-low) 0% 25%,
            var(--surface-container-lowest) 0% 50%
          )
          50% / 16px 16px;
        overflow: hidden;
        touch-action: none;
      }

      .cmp__img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
        -webkit-user-select: none;
        user-select: none;
        pointer-events: none;
      }

      .cmp__img--out {
        clip-path: inset(0 0 0 var(--pos));
      }

      .cmp__tag {
        position: absolute;
        top: 12px;
        z-index: 2;
        padding: 6px 12px;
        border-radius: var(--shape-full);
        background: color-mix(in srgb, var(--surface-container-lowest) 88%, transparent);
        box-shadow: var(--elev-1);
        color: var(--on-surface);
        font: var(--type-label-medium);
        letter-spacing: 0.2px;
        pointer-events: none;
        backdrop-filter: blur(8px);
      }

      .cmp__tag--a {
        left: 12px;
      }

      .cmp__tag--b {
        right: 12px;
      }

      .cmp__line {
        position: absolute;
        top: 0;
        bottom: 0;
        left: var(--pos);
        z-index: 2;
        width: 2px;
        margin-left: -1px;
        background: var(--surface-container-lowest);
        box-shadow: 0 0 0 1px color-mix(in srgb, var(--scrim) 14%, transparent);
        pointer-events: none;
      }

      .cmp__handle {
        position: absolute;
        top: 50%;
        left: 50%;
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--surface-container-lowest);
        color: var(--primary);
        box-shadow:
          0 0 0 1px color-mix(in srgb, var(--scrim) 8%, transparent),
          var(--elev-2);
        transform: translate(-50%, -50%);
      }

      .cmp__handle::before,
      .cmp__handle::after {
        content: '';
        position: absolute;
        width: 0;
        height: 0;
        border-block: 5px solid transparent;
      }

      .cmp__handle::before {
        left: 9px;
        border-right: 6px solid currentColor;
      }

      .cmp__handle::after {
        right: 9px;
        border-left: 6px solid currentColor;
      }

      .cmp__range {
        position: absolute;
        inset: 0;
        z-index: 3;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: ew-resize;
        appearance: none;
        background: none;
      }

      .stats {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.45fr) minmax(
            0,
            1.15fr
          ) minmax(0, 0.9fr) minmax(0, 0.9fr);
        gap: 8px;
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
      }

      .stat {
        display: grid;
        align-content: start;
        gap: 4px;
        min-width: 0;
        padding: 12px;
        border-radius: var(--shape-md);
        background: var(--surface-container-low);
      }

      .stat dt {
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        letter-spacing: 0.2px;
      }

      .stat dd {
        margin: 0;
        color: var(--on-surface);
        font: 500 13px/18px var(--mono);
        font-variant-numeric: tabular-nums;
      }

      .stat dd.good {
        color: var(--primary);
      }

      .stat dd.warn {
        color: var(--error);
      }

      .modal__actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
      }

      @media (max-width: 780px) {
        .modal {
          --m3e-dialog-max-width: calc(100vw - 16px);
          --m3e-dialog-max-height: calc(100svh - 16px);
        }

        .modal__body {
          width: calc(100vw - 64px);
        }

        .cmp {
          height: clamp(200px, 46svh, 420px);
        }

        .stats {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .modal__actions m3e-button {
          flex: 1;
        }
      }
    `,
  ]

  item: Item | null = null
  pos = 50

  private queue = new ContextConsumer(this, { context: queueContext, subscribe: true })

  render() {
    if (!this.item) return nothing
    const item = this.item
    const queue = this.queue.value

    return html`
      <m3e-dialog
        class="modal"
        dismissible
        close-label=${strings.close()}
        @closed=${this.onDialogClosed}
      >
        ${iconIn('close', 'close-icon')}
        <div slot="header" class="modal__title">
          <h2 id="cmpName">${item.name}</h2>
          <p class="modal__sub">${strings.cmpSub()}</p>
        </div>

        <div class="modal__body">
          <div class="cmp" style="--pos:${this.pos}%">
            <img class="cmp__img" src=${queue?.previewUrl(item) ?? ''} alt=${strings.original()} />
            <img
              class="cmp__img cmp__img--out"
              src=${queue?.resultUrl(item) ?? ''}
              alt=${strings.compressed()}
            />
            <span class="cmp__tag cmp__tag--a">${strings.original()}</span>
            <span class="cmp__tag cmp__tag--b">${strings.compressed()}</span>
            <div class="cmp__line" aria-hidden="true"><span class="cmp__handle"></span></div>
            <input
              class="cmp__range"
              type="range"
              min="0"
              max="100"
              .value=${String(this.pos)}
              aria-label=${strings.reveal()}
              @input=${this.onSlide}
            />
          </div>

          <dl class="stats">
            ${this.stats().map(
              (stat) => html`
                <div class="stat">
                  <dt>${stat.label}</dt>
                  <dd class=${stat.tone ?? ''}>${stat.value}</dd>
                </div>
              `,
            )}
          </dl>
        </div>

        <div slot="actions" class="modal__actions" end>
          <m3e-button variant="filled" @click=${this.download}>
            ${iconIn('download', 'icon')}
            <span>${strings.download()}</span>
          </m3e-button>
        </div>
      </m3e-dialog>
    `
  }

  async open(item: Item): Promise<void> {
    this.item = item
    this.pos = 50
    await this.updateComplete
    await this.dialog?.show()
  }

  close = (): void => {
    void this.dialog?.hide()
  }

  private get dialog(): M3eDialog | null {
    return this.renderRoot.querySelector<M3eDialog>('m3e-dialog')
  }

  private stats(): Stat[] {
    const item = this.item
    if (!item?.result) return []
    const result = item.result

    const out = result.blob.size
    const saved = item.size - out
    const delta = deltaOf(item, result).text
    const resized = isResized(result)

    return [
      { label: strings.statOriginal(), value: formatBytes(item.size) },
      { label: strings.statOutput(), value: formatBytes(out) },
      {
        label: strings.statSaved(),
        value:
          saved > 0
            ? strings.savedDown(formatBytes(saved), delta)
            : saved < 0
              ? strings.savedUp(formatBytes(-saved), delta)
              : strings.savedNone(),
        tone: saved > 0 ? 'good' : saved < 0 ? 'warn' : '',
      },
      {
        label: resized ? strings.statDimensions() : strings.statResolution(),
        value: `${result.width}×${result.height}`,
      },
      { label: strings.statFormat(), value: typeLabel(item.type, result.type) },
      { label: strings.statTarget(), value: formatBytes(result.targetBytes) },
    ]
  }

  private onSlide = (event: Event): void => {
    this.pos = Number((event.target as HTMLInputElement).value)
  }

  private onDialogClosed = (): void => {
    this.item = null
  }

  private download = (): void => {
    if (this.item) this.queue.value?.download(this.item)
  }
}

customElements.define('compare-dialog', CompareDialog)
