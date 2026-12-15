import { ContextConsumer } from '@lit/context'
import { Task } from '@lit/task'
import { css, html, nothing } from 'lit'
import { formatBytes } from '../core/format'
import { prettyType } from '../core/formats'
import { thumbnail, dropThumbnail } from '../core/thumbs'
import type { Item, ItemStatus } from '../core/types'
import { strings } from '../i18n/strings'
import { queueContext } from './context'
import { AppElement } from './element'
import { emit } from './events'
import { icon } from './icons'
import { deltaOf, errorText, isResized, typeLabel } from './item-view'
import { controls, reset } from './styles'

interface Part {
  text: string
  className?: string
}

/** One row: file, what happened to it, and the numbers either side. */
export class ItemRow extends AppElement {
  static properties = {
    item: { attribute: false },
    /* Mirrored onto the host, where the styles below select on it. */
    state: { reflect: true },
    retryable: { attribute: false },
    loaded: { state: true },
  }

  static styles = [
    reset,
    controls,
    css`
      :host {
        content-visibility: auto;
        contain-intrinsic-size: auto 72px;
        position: relative;
        display: flex;
        align-items: center;
        gap: 4px;
        height: 72px;
        padding: 0 8px 0 16px;
        border-bottom: 1px solid color-mix(in srgb, var(--outline-variant) 45%, transparent);
        transition: background 0.16s var(--ease-standard);
      }

      :host(:last-child) {
        border-bottom: 0;
      }

      :host(:hover) {
        background: var(--surface-container-low);
      }

      .item__hit {
        display: grid;
        grid-template-columns: 48px minmax(0, 1fr) auto auto;
        align-items: center;
        gap: 14px;
        flex: 1;
        height: 100%;
        min-width: 0;
        padding: 0;
        border: 0;
        background: none;
        text-align: left;
        cursor: pointer;
      }

      .item__hit:disabled {
        cursor: default;
      }

      .item__hit:focus-visible {
        outline-offset: -3px;
        border-radius: var(--shape-md);
      }

      .item__thumb {
        display: block;
        width: 48px;
        height: 48px;
        border-radius: var(--shape-md);
        background-color: var(--surface-container-high);
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2376786b' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'/%3E%3Ccircle cx='9' cy='9' r='2'/%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/%3E%3C/svg%3E");
        background-position: center;
        background-repeat: no-repeat;
        background-size: 22px 22px;
        overflow: hidden;
      }

      .item__thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        opacity: 0;
        transition: opacity 0.2s var(--ease-standard);
      }

      .item__thumb img.is-loaded {
        opacity: 1;
      }

      .item__body {
        display: grid;
        gap: 2px;
        min-width: 0;
      }

      .item__name {
        overflow: hidden;
        color: var(--on-surface);
        font: 500 15px/20px var(--sans);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .item__meta {
        overflow: hidden;
        color: var(--on-surface-variant);
        font: 400 12px/16px var(--mono);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .item__meta span + span::before {
        content: '·';
        margin: 0 6px;
        color: var(--outline);
      }

      .item__status {
        justify-self: end;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 76px;
        height: 28px;
        padding: 0 12px;
        border-radius: var(--shape-sm);
        background: var(--surface-container-high);
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        white-space: nowrap;
      }

      .item__status[data-state='working'] {
        background: var(--tertiary-container);
        color: var(--on-tertiary-container);
      }

      .item__status[data-state='working']::before {
        content: '';
        width: 6px;
        height: 6px;
        margin-right: 6px;
        border-radius: 50%;
        background: currentColor;
        animation: pulse 1.1s ease-in-out infinite;
      }

      @keyframes pulse {
        0%,
        100% {
          opacity: 0.35;
          transform: scale(0.8);
        }

        50% {
          opacity: 1;
          transform: scale(1);
        }
      }

      .item__status[data-state='done'] {
        background: var(--primary-container);
        color: var(--on-primary-container);
      }

      .item__status[data-state='stale'] {
        background: var(--secondary-container);
        color: var(--on-secondary-container);
      }

      .item__status[data-state='error'] {
        background: var(--error-container);
        color: var(--on-error-container);
      }

      .item__numbers {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        color: var(--on-surface-variant);
        font: 400 12px/16px var(--mono);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .item__from {
        min-width: 54px;
        text-align: right;
        color: var(--on-surface-variant);
      }

      .item__arrow {
        color: var(--outline);
      }

      .item__to {
        min-width: 54px;
        text-align: right;
        color: var(--on-surface);
        font-weight: 500;
      }

      .item__delta {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 60px;
        height: 24px;
        padding: 0 8px;
        border-radius: var(--shape-sm);
        background: var(--primary-container);
        color: var(--on-primary-container);
        font: 500 11px/16px var(--mono);
      }

      .item__delta:empty {
        padding: 0;
        background: none;
      }

      .item__delta.is-warn {
        background: var(--error-container);
        color: var(--on-error-container);
      }

      :host([state='queued']) .item__delta,
      :host([state='working']) .item__delta {
        padding: 0;
        background: none;
        color: var(--on-surface-variant);
      }

      :host([state='error']) {
        background: color-mix(in srgb, var(--error-container) 32%, var(--surface-container-lowest));
      }

      :host([state='error']) .item__meta {
        color: var(--error);
      }

      :host([state='error']) .item__thumb img {
        display: none;
      }

      :host([state='stale']) .item__delta {
        padding: 0;
        background: none;
        color: var(--on-surface-variant);
      }

      :host([state='stale']) .item__to {
        color: var(--on-surface-variant);
        text-decoration: line-through;
        text-decoration-color: var(--outline);
      }

      .item__actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        width: 112px;
        opacity: 0;
        transition: opacity 0.16s var(--ease-standard);
      }

      .item__actions .iconbtn:first-child {
        color: var(--primary);
      }

      .item__actions .iconbtn:nth-child(2) {
        color: var(--tertiary);
      }

      .item__actions .iconbtn:last-child:hover {
        color: var(--error);
      }

      :host(:hover) .item__actions,
      :host(:focus-within) .item__actions,
      :host([state='error']) .item__actions {
        opacity: 1;
      }

      .item__bar {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        height: 4px;
        overflow: hidden;
        opacity: 0;
        pointer-events: none;
        background: color-mix(in srgb, var(--tertiary-container) 70%, transparent);
      }

      :host([state='working']) .item__bar {
        opacity: 1;
      }

      .item__bar span {
        display: block;
        width: 34%;
        height: 100%;
        border-radius: var(--shape-full);
        background: var(--tertiary);
        animation: slide 1.25s var(--ease-emphasized) infinite;
      }

      @keyframes slide {
        from {
          transform: translateX(-110%);
        }

        to {
          transform: translateX(380%);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .item__bar span {
          width: 100%;
          background: var(--tertiary);
        }
      }

      @media (max-width: 780px) {
        :host {
          contain-intrinsic-size: auto 64px;
          height: 64px;
          padding-left: 12px;
        }

        .item__hit {
          grid-template-columns: 40px minmax(0, 1fr) auto;
          gap: 10px;
        }

        .item__status {
          display: none;
        }

        .item__thumb {
          width: 40px;
          height: 40px;
          border-radius: var(--shape-sm);
        }

        .item__from {
          display: none;
        }

        .item__arrow {
          display: none;
        }

        .item__to {
          min-width: 48px;
        }

        .item__delta {
          min-width: 52px;
        }

        .item__actions {
          width: auto;
          opacity: 1;
        }

        .item__actions .iconbtn--sm {
          width: 33px;
          height: 33px;
        }
      }

      @media (max-width: 560px) {
        .item__meta {
          font-size: 11px;
          letter-spacing: -0.2px;
        }

        .item__meta .meta-from {
          display: none;
        }

        .item__numbers {
          gap: 4px;
          font-size: 11px;
        }

        .item__to {
          min-width: 40px;
        }

        .item__delta {
          min-width: 42px;
          padding: 0 4px;
        }
      }
    `,
  ]

  item!: Item
  state!: ItemStatus
  retryable = false
  loaded = false

  private queue = new ContextConsumer(this, { context: queueContext, subscribe: true })

  /* The preview is decoded in the background; until it lands the row shows the
     placeholder. A row only ever sees its own file. */
  private thumb = new Task(this, {
    args: () => [this.item?.file] as const,
    task: async ([file]) => (file ? thumbnail(file) : ''),
  })

  disconnectedCallback(): void {
    super.disconnectedCallback()
    if (this.item) dropThumbnail(this.item.file)
  }

  render() {
    const item = this.item
    const status = this.state
    const result = item.state === 'done' ? item.result : null

    const delta = result ? deltaOf(item, result) : { text: '', warn: false }

    return html`
      <button
        class="item__hit"
        type="button"
        ?disabled=${item.state === 'error'}
        @click=${this.openCompare}
      >
        <span class="item__thumb">
          ${this.thumb.render({
            complete: (url) =>
              url
                ? html`<img
                    alt=""
                    loading="lazy"
                    decoding="async"
                    src=${url}
                    class=${this.loaded ? 'is-loaded' : ''}
                    @load=${() => (this.loaded = true)}
                    @error=${this.onThumbError}
                  />`
                : nothing,
            pending: () => nothing,
            error: () => nothing,
          })}
        </span>
        <span class="item__body">
          <span class="item__name">${item.name}</span>
          <span class="item__meta">
            ${this.describe().map((part) =>
              part.className
                ? html`<span class=${part.className}>${part.text}</span>`
                : html`<span>${part.text}</span>`,
            )}
          </span>
        </span>
        <span class="item__status" data-state=${status}>${strings.status(status)}</span>
        <span class="item__numbers">
          <span class="item__from">${formatBytes(item.size)}</span>
          <span class="item__arrow" aria-hidden="true" ?hidden=${item.state === 'error'}>→</span>
          <span class="item__to">${result ? formatBytes(result.blob.size) : ''}</span>
          <span class="item__delta ${delta.warn ? 'is-warn' : ''}">${delta.text}</span>
        </span>
      </button>
      <span class="item__actions">
        <button
          class="iconbtn iconbtn--sm"
          type="button"
          aria-label=${strings.rowDownload()}
          ?hidden=${!item.result}
          ?disabled=${item.state === 'error'}
          @click=${this.download}
        >
          ${icon('download')}
        </button>
        <button
          class="iconbtn iconbtn--sm"
          type="button"
          aria-label=${strings.rowRetry()}
          ?hidden=${!(item.state === 'error' && this.retryable)}
          @click=${this.retry}
        >
          ${icon('refresh')}
        </button>
        <button
          class="iconbtn iconbtn--sm"
          type="button"
          aria-label=${strings.rowRemove()}
          @click=${this.removeItem}
        >
          ${icon('close')}
        </button>
      </span>
      <span class="item__bar" aria-hidden="true"><span></span></span>
    `
  }

  private describe(): Part[] {
    const item = this.item

    if (item.state === 'error') return [{ text: errorText(item) }]

    if (item.state === 'done' && item.result) {
      const result = item.result
      const parts: Part[] = [
        { text: `${result.width}×${result.height}` },
        { text: typeLabel(item.type, result.type) },
      ]

      if (isResized(result)) {
        parts.push({
          text: strings.metaFrom(result.originalWidth, result.originalHeight),
          className: 'meta-from',
        })
      }

      return parts
    }

    return [{ text: formatBytes(item.size) }, { text: prettyType(item.type) }]
  }

  private onThumbError = (event: Event): void => {
    const img = event.target as HTMLImageElement
    this.loaded = false
    img.removeAttribute('src')
  }

  private openCompare = (): void => {
    emit(this, 'compare-request', { item: this.item })
  }

  private download = (): void => this.queue.value?.download(this.item)

  private retry = (): void => this.queue.value?.retry(this.item)

  private removeItem = (): void => this.queue.value?.remove(this.item)
}

customElements.define('item-row', ItemRow)
