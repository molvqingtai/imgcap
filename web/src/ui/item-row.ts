import { ContextConsumer } from '@lit/context'
import { Task } from '@lit/task'
import { css, html, nothing } from 'lit'
import { formatBytes, percentLabel, percentValue, prettyType } from '../core/format'
import { strings } from '../core/strings'
import { thumbnail, dropThumbnail } from '../core/thumbs'
import type { Item } from '../core/types'
import { queueContext } from './context'
import { AppElement } from './element'
import { icon } from './icons'
import { controls, reset } from './styles'

interface Part {
  text: string
  className?: string
}

/** One row: file, what happened to it, and the numbers either side. */
export class ItemRow extends AppElement {
  static properties = {
    item: { attribute: false },
    loaded: { state: true },
  }

  static styles = [
    reset,
    controls,
    css`
      :host {
        content-visibility: auto;
        contain-intrinsic-size: auto 58px;
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        height: 58px;
        padding: 0 10px 0 12px;
        border-bottom: 1px solid var(--line);
        transition: background 0.12s ease;
      }

      :host(:last-child) {
        border-bottom: 0;
      }

      :host(:hover) {
        background: var(--surface-2);
      }

      .item__hit {
        display: grid;
        grid-template-columns: 40px minmax(0, 1fr) 76px 224px;
        align-items: center;
        gap: 12px;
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

      .item__thumb {
        display: block;
        width: 40px;
        height: 40px;
        border: 1px solid var(--line);
        border-radius: var(--r-sm);
        background: var(--surface-3);
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23b9c2b2' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'/%3E%3Ccircle cx='9' cy='9' r='2'/%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/%3E%3C/svg%3E");
        background-position: center;
        background-repeat: no-repeat;
        background-size: 18px 18px;
        overflow: hidden;
      }

      .item__thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        opacity: 0;
        transition: opacity 0.16s ease;
      }

      .item__thumb img.is-loaded {
        opacity: 1;
      }

      .item__body {
        display: grid;
        gap: 1px;
        min-width: 0;
      }

      .item__name {
        overflow: hidden;
        font-size: 13px;
        font-weight: 500;
        letter-spacing: -0.005em;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .item__meta {
        overflow: hidden;
        font: 400 11px/1.4 var(--mono);
        color: var(--muted);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .item__meta span + span::before {
        content: ' · ';
        color: var(--line-2);
      }

      .item__status {
        justify-self: end;
        padding: 3px 0;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.01em;
        color: var(--muted);
        text-align: right;
        white-space: nowrap;
      }

      .item__status[data-state='working'] {
        color: var(--orange);
      }

      .item__status[data-state='done'] {
        color: var(--green);
      }

      .item__status[data-state='stale'] {
        color: var(--amber);
      }

      .item__status[data-state='error'] {
        color: var(--danger);
      }

      .item__numbers {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        font: 400 12px/1 var(--mono);
        font-variant-numeric: tabular-nums;
        color: var(--ink-2);
        white-space: nowrap;
      }

      .item__from {
        min-width: 58px;
        text-align: right;
        color: var(--muted);
      }

      .item__arrow {
        color: var(--line-2);
      }

      .item__to {
        min-width: 58px;
        text-align: right;
        color: var(--ink);
        font-weight: 500;
      }

      .item__delta {
        min-width: 58px;
        padding: 3px 0;
        border-radius: 5px;
        background: var(--lime-soft);
        color: var(--lime-ink);
        font-size: 11px;
        font-weight: 500;
        text-align: center;
      }

      .item__delta:empty {
        background: none;
      }

      .item__delta.is-warn {
        background: var(--danger-soft);
        color: var(--danger);
      }

      :host([state='queued']) .item__delta,
      :host([state='working']) .item__delta {
        background: none;
        color: var(--muted);
      }

      :host([state='error']) {
        background: #fffbfa;
      }

      :host([state='error']) .item__meta {
        color: var(--danger);
      }

      :host([state='error']) .item__thumb img {
        display: none;
      }

      :host([state='stale']) .item__delta {
        background: var(--surface-3);
        color: var(--muted);
      }

      :host([state='stale']) .item__to {
        color: var(--muted);
        text-decoration: line-through;
        text-decoration-color: var(--line-2);
      }

      .item__actions {
        display: flex;
        justify-content: flex-end;
        width: 80px;
        gap: 1px;
        opacity: 0;
        transition: opacity 0.14s ease;
      }

      :host(:hover) .item__actions,
      :host(:focus-within) .item__actions {
        opacity: 1;
      }

      .item__bar {
        position: absolute;
        right: 12px;
        bottom: 0;
        left: 12px;
        height: 2px;
        overflow: hidden;
        border-radius: 2px;
        opacity: 0;
        pointer-events: none;
      }

      :host([state='working']) .item__bar {
        opacity: 1;
      }

      .item__bar span {
        display: block;
        width: 38%;
        height: 100%;
        border-radius: 2px;
        background: linear-gradient(90deg, transparent, var(--orange), transparent);
        animation: slide 1.1s linear infinite;
      }

      @keyframes slide {
        from {
          transform: translateX(-100%);
        }

        to {
          transform: translateX(320%);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .item__bar span {
          width: 100%;
          background: var(--lime-2);
        }
      }

      @media (max-width: 780px) {
        :host {
          contain-intrinsic-size: auto 56px;
          height: 56px;
          padding-left: 8px;
        }

        .item__hit {
          grid-template-columns: 36px minmax(0, 1fr) auto;
          gap: 10px;
        }

        .item__status {
          display: none;
        }

        .item__thumb {
          width: 36px;
          height: 36px;
        }

        .item__from {
          display: none;
        }

        .item__arrow {
          display: none;
        }

        .item__delta {
          min-width: 50px;
        }

        .item__actions {
          opacity: 1;
        }
      }

      @media (max-width: 560px) {
        .item__meta .meta-from {
          display: none;
        }

        .item__numbers {
          gap: 6px;
        }

        .item__to {
          min-width: 50px;
        }

        .item__delta {
          min-width: 46px;
        }
      }
    `,
  ]

  item!: Item
  loaded = false

  private queue = new ContextConsumer(this, { context: queueContext, subscribe: true })

  /* The preview is decoded in the background; until it lands the row shows the
     placeholder. A row only ever sees its own file. */
  private thumb = new Task(this, {
    args: () => [this.item?.file] as const,
    task: ([file]) => (file ? thumbnail(file) : Promise.resolve('')),
  })

  willUpdate(changed: Map<string, unknown>): void {
    const item = this.item
    if (!item) return
    if (changed.has('item')) this.setAttribute('data-id', String(item.id))
  }

  /* The host carries the status: the styles key their colours off it. */
  updated(): void {
    const item = this.item
    if (!item) return
    const status = this.queue.value?.status(item) ?? item.state
    if (this.getAttribute('state') !== status) this.setAttribute('state', status)
  }

  disconnectedCallback(): void {
    super.disconnectedCallback()
    if (this.item) dropThumbnail(this.item.file)
  }

  render() {
    const item = this.item
    const queue = this.queue.value
    const status = queue ? queue.status(item) : item.state
    const t = strings
    const result = item.state === 'done' ? item.result : null

    let delta = ''
    let warn = false
    if (result) {
      if (result.keptOriginal) {
        // Nothing was re-encoded: the file already fits, so both sides match.
        delta = strings.kept()
      } else {
        const percent = percentValue(item.size - result.blob.size, item.size)
        delta = percentLabel(percent)
        // Anything that ends up bigger gets the warning colour, however slight.
        warn = percent < 0
      }
    }

    const canRetry = queue ? queue.canRetry(item) : false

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
        <span class="item__status" data-state=${status}>${t.status(status)}</span>
        <span class="item__numbers">
          <span class="item__from">${formatBytes(item.size)}</span>
          <span class="item__arrow" aria-hidden="true" ?hidden=${item.state === 'error'}>→</span>
          <span class="item__to">${result ? formatBytes(result.blob.size) : ''}</span>
          <span class="item__delta ${warn ? 'is-warn' : ''}">${delta}</span>
        </span>
      </button>
      <span class="item__actions">
        <button
          class="iconbtn iconbtn--sm"
          type="button"
          aria-label=${t.rowDownload()}
          ?hidden=${!item.result}
          ?disabled=${item.state === 'error'}
          @click=${this.download}
        >
          ${icon('download')}
        </button>
        <button
          class="iconbtn iconbtn--sm"
          type="button"
          aria-label=${t.rowRetry()}
          ?hidden=${!(item.state === 'error' && canRetry)}
          @click=${this.retry}
        >
          ${icon('refresh')}
        </button>
        <button
          class="iconbtn iconbtn--sm"
          type="button"
          aria-label=${t.rowRemove()}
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

    if (item.state === 'error') {
      const issue = item.issue
      if (issue === 'unsupported') return [{ text: strings.errUnsupported() }]
      if (issue === 'empty') return [{ text: strings.errEmpty() }]
      if (issue === 'tooLarge') return [{ text: strings.errTooLarge() }]
      return [{ text: item.error || strings.errFailed() }]
    }

    if (item.state === 'done' && item.result) {
      const result = item.result
      const resized =
        result.width !== result.originalWidth || result.height !== result.originalHeight
      const inputLabel = prettyType(item.type)
      const outputLabel = prettyType(result.type)
      const parts: Part[] = [
        { text: `${result.width}×${result.height}` },
        { text: inputLabel === outputLabel ? outputLabel : `${inputLabel} → ${outputLabel}` },
      ]

      if (resized) {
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
    this.dispatchEvent(
      new CustomEvent('compare-request', {
        detail: { item: this.item },
        bubbles: true,
        composed: true,
      }),
    )
  }

  private download = (): void => this.queue.value?.download(this.item)

  private retry = (): void => this.queue.value?.retry(this.item)

  private removeItem = (): void => this.queue.value?.remove(this.item)
}

customElements.define('item-row', ItemRow)
