import { ContextConsumer } from '@lit/context'
import { css, html, nothing } from 'lit'
import { formatBytes } from '../core/format'
import { strings } from '../i18n/strings'
import type { Item } from '../core/types'
import { queueContext } from './context'
import { AppElement } from './element'
import { icon } from './icons'
import { deltaOf, isResized, typeLabel } from './item-view'
import { controls, reset } from './styles'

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
    controls,
    css`
      .modal {
        width: min(900px, calc(100vw - 32px));
        max-height: calc(100svh - 32px);
        padding: 0;
        border: 0;
        border-radius: var(--shape-2xl);
        background: var(--surface-container-high);
        color: var(--on-surface);
        box-shadow: var(--elev-3);
        overflow: hidden;
      }

      .modal::backdrop {
        background: color-mix(in srgb, var(--scrim) 34%, transparent);
        backdrop-filter: blur(4px);
      }

      .modal[open] {
        display: flex;
        flex-direction: column;
        animation: dialog-in 0.22s var(--ease-emphasized);
      }

      @keyframes dialog-in {
        from {
          opacity: 0;
          transform: translateY(10px) scale(0.96);
        }
      }

      .modal__head {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 20px 16px 14px 24px;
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

      .modal__head .iconbtn {
        flex: none;
        margin-left: auto;
        margin-top: -4px;
      }

      .cmp {
        --pos: 50%;
        position: relative;
        flex: 0 1 auto;
        height: clamp(220px, 50svh, 460px);
        margin: 0 20px;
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
        margin: 18px 20px 0;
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

      .modal__foot {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        padding: 18px 20px 20px;
      }

      @media (max-width: 780px) {
        .modal {
          width: calc(100vw - 16px);
          max-height: calc(100svh - 16px);
        }

        .modal__head {
          padding: 18px 12px 12px 20px;
        }

        .cmp {
          height: clamp(200px, 46svh, 420px);
          margin: 0 14px;
        }

        .stats {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          margin: 14px 14px 0;
        }

        .modal__foot {
          padding: 16px 14px 16px;
        }

        .modal__foot .btn {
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
      <dialog
        class="modal"
        aria-labelledby="cmpName"
        @click=${this.onBackdrop}
        @close=${this.onClose}
      >
        <div class="modal__head">
          <div class="modal__title">
            <h2 id="cmpName">${item.name}</h2>
            <p class="modal__sub">${strings.cmpSub()}</p>
          </div>
          <button class="iconbtn" type="button" aria-label=${strings.close()} @click=${this.close}>
            ${icon('close')}
          </button>
        </div>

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

        <div class="modal__foot">
          <button class="btn btn--ink" type="button" @click=${this.download}>
            ${icon('download', 'icon')}
            <span>${strings.download()}</span>
          </button>
        </div>
      </dialog>
    `
  }

  async open(item: Item): Promise<void> {
    this.item = item
    this.pos = 50
    await this.updateComplete
    const dialog = this.dialog
    if (dialog && !dialog.open) dialog.showModal()
  }

  close = (): void => {
    this.dialog?.close()
  }

  private get dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector<HTMLDialogElement>('.modal')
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

  private onBackdrop = (event: MouseEvent): void => {
    if (event.target === this.dialog) this.close()
  }

  private onClose = (): void => {
    this.item = null
  }

  private download = (): void => {
    if (this.item) this.queue.value?.download(this.item)
  }
}

customElements.define('compare-dialog', CompareDialog)
