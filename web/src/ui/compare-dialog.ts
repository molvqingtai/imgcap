import { LitElement, css, html, nothing } from 'lit'
import { formatBytes, percentLabel, percentValue, prettyType } from '../core/format'
import type { I18n } from '../core/i18n'
import type { Queue } from '../core/queue'
import type { Item } from '../core/types'
import { icon } from './icons'
import { controls, reset } from './styles'

interface Stat {
  label: string
  value: string
  tone?: string
}

/** Before and after, dragged across the same picture. */
export class CompareDialog extends LitElement {
  static properties = {
    item: { state: true },
    pos: { state: true },
    queue: { attribute: false },
    i18n: { attribute: false },
  }

  static styles = [
    reset,
    controls,
    css`
      .modal {
        width: min(880px, calc(100vw - 32px));
        max-height: calc(100svh - 40px);
        padding: 0;
        border: 1px solid var(--line);
        border-radius: 16px;
        background: var(--surface);
        color: var(--ink);
        box-shadow: var(--shadow-3);
        overflow: hidden;
      }

      .modal::backdrop {
        background: rgb(17 21 19 / 38%);
        backdrop-filter: blur(3px);
      }

      .modal[open] {
        display: flex;
        flex-direction: column;
        animation: pop 0.16s ease-out;
      }

      @keyframes pop {
        from {
          opacity: 0;
          transform: translateY(6px) scale(0.99);
        }
      }

      .modal__head {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 14px 14px 12px 18px;
        border-bottom: 1px solid var(--line);
      }

      .modal__title {
        min-width: 0;
      }

      .modal__title h2 {
        margin: 0;
        overflow: hidden;
        font-size: 15px;
        font-weight: 600;
        letter-spacing: -0.015em;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .modal__sub {
        margin: 2px 0 0;
        font: 400 11px/1.4 var(--mono);
        color: var(--muted);
      }

      .modal__head .iconbtn {
        margin-left: auto;
      }

      .cmp {
        --pos: 50%;
        position: relative;
        flex: 0 1 auto;
        height: clamp(220px, 52svh, 460px);
        background: repeating-conic-gradient(#f2f5ec 0% 25%, #fdfefb 0% 50%) 50% / 14px 14px;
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
        top: 10px;
        z-index: 2;
        padding: 3px 7px;
        border-radius: 5px;
        background: rgb(255 255 255 / 92%);
        box-shadow: var(--shadow-1);
        font: 500 10px/1.6 var(--mono);
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--ink-2);
        pointer-events: none;
      }

      .cmp__tag--a {
        left: 10px;
      }

      .cmp__tag--b {
        right: 10px;
      }

      .cmp__line {
        position: absolute;
        top: 0;
        bottom: 0;
        left: var(--pos);
        z-index: 2;
        width: 2px;
        margin-left: -1px;
        background: var(--surface);
        box-shadow: 0 0 0 1px rgb(17 21 19 / 12%);
        pointer-events: none;
      }

      .cmp__handle {
        position: absolute;
        top: 50%;
        left: 50%;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: var(--surface);
        box-shadow:
          0 1px 3px rgb(17 21 19 / 22%),
          0 0 0 1px rgb(17 21 19 / 6%);
        transform: translate(-50%, -50%);
      }

      .cmp__handle::before,
      .cmp__handle::after {
        content: '';
        position: absolute;
        width: 0;
        height: 0;
        border-block: 4px solid transparent;
      }

      .cmp__handle::before {
        left: 8px;
        border-right: 5px solid var(--ink-2);
      }

      .cmp__handle::after {
        right: 8px;
        border-left: 5px solid var(--ink-2);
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
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 1px;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--line);
        background: var(--line);
      }

      .stat {
        display: grid;
        gap: 3px;
        padding: 11px 12px;
        background: var(--surface);
      }

      .stat dt {
        font: 500 10px/1 var(--sans);
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--muted);
      }

      .stat dd {
        margin: 0;
        font: 500 13px/1 var(--mono);
        font-variant-numeric: tabular-nums;
        color: var(--ink);
      }

      .stat dd.good {
        color: var(--lime-ink);
      }

      .stat dd.warn {
        color: var(--danger);
      }

      .modal__foot {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        padding: 12px 14px 12px 18px;
        border-top: 1px solid var(--line);
        background: var(--surface-2);
      }

      @media (max-width: 780px) {
        .stats {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .modal {
          width: calc(100vw - 16px);
          max-height: calc(100svh - 16px);
        }

        .modal__head,
        .modal__foot {
          padding-left: 14px;
        }

        .modal__foot .btn--ink {
          flex: 1;
          justify-content: center;
        }

        .cmp {
          min-height: 200px;
          max-height: 46svh;
        }
      }
    `,
  ]

  item: Item | null = null
  pos = 50
  queue!: Queue
  i18n!: I18n

  private off?: () => void
  private offI18n?: () => void

  connectedCallback(): void {
    super.connectedCallback()
    this.bind()
  }

  disconnectedCallback(): void {
    this.off?.()
    this.offI18n?.()
    this.off = undefined
    this.offI18n = undefined
    super.disconnectedCallback()
  }

  willUpdate(): void {
    this.bind()
  }

  render() {
    if (!this.item) return nothing
    const t = (key: string, vars?: Record<string, unknown>) => this.i18n.t(key, vars)
    const item = this.item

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
            <p class="modal__sub">${t('cmpSub')}</p>
          </div>
          <button class="iconbtn" type="button" aria-label=${t('close')} @click=${this.close}>
            ${icon('close')}
          </button>
        </div>

        <div class="cmp" style="--pos:${this.pos}%">
          <img class="cmp__img" src=${this.queue.previewUrl(item)} alt=${t('original')} />
          <img class="cmp__img cmp__img--out" src=${item.outUrl} alt=${t('compressed')} />
          <span class="cmp__tag cmp__tag--a">${t('original')}</span>
          <span class="cmp__tag cmp__tag--b">${t('compressed')}</span>
          <div class="cmp__line" aria-hidden="true"><span class="cmp__handle"></span></div>
          <input
            class="cmp__range"
            type="range"
            min="0"
            max="100"
            .value=${String(this.pos)}
            aria-label=${t('reveal')}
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
            <span>${t('download')}</span>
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
    const t = (key: string, vars?: Record<string, unknown>) => this.i18n.t(key, vars)
    const result = item.result

    const out = result.blob.size
    const saved = item.size - out
    const delta = percentLabel(percentValue(saved, item.size))
    const resized = result.width !== result.originalWidth || result.height !== result.originalHeight

    return [
      { label: t('statOriginal'), value: formatBytes(item.size) },
      { label: t('statOutput'), value: formatBytes(out) },
      {
        label: t('statSaved'),
        value:
          saved > 0
            ? t('savedDown', { size: formatBytes(saved), delta })
            : saved < 0
              ? t('savedUp', { size: formatBytes(-saved), delta })
              : t('savedNone'),
        tone: saved > 0 ? 'good' : saved < 0 ? 'warn' : '',
      },
      {
        label: resized ? t('statDimensions') : t('statResolution'),
        value: `${result.width}×${result.height}`,
      },
      {
        label: t('statFormat'),
        value:
          prettyType(item.type) === prettyType(result.type)
            ? prettyType(result.type)
            : `${prettyType(item.type)} → ${prettyType(result.type)}`,
      },
      { label: t('statTarget'), value: formatBytes(result.targetBytes) },
    ]
  }

  private bind(): void {
    if (!this.off && this.queue) this.off = this.queue.subscribe(() => this.requestUpdate())
    if (!this.offI18n && this.i18n) this.offI18n = this.i18n.subscribe(() => this.requestUpdate())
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
    if (this.item) this.queue.download(this.item)
  }
}

customElements.define('compare-dialog', CompareDialog)
