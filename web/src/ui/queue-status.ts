import { LitElement, css, html } from 'lit'
import { formatBytes, percentLabel, percentValue } from '../core/format'
import type { I18n } from '../core/i18n'
import type { Queue } from '../core/queue'
import { icon } from './icons'
import { controls, reset } from './styles'

interface TotalsPart {
  text: string
  className?: string
}

/** The bar at the foot of the queue: how much, how far, and the two buttons. */
export class QueueStatus extends LitElement {
  static properties = {
    queue: { attribute: false },
    i18n: { attribute: false },
  }

  static styles = [
    reset,
    controls,
    css`
      :host {
        display: block;
      }

      .status {
        display: flex;
        align-items: center;
        gap: 16px;
        min-height: 50px;
        padding: 8px 10px 8px 14px;
        border-top: 1px solid var(--line);
        background: var(--surface-2);
      }

      .status__summary {
        display: flex;
        align-items: baseline;
        gap: 10px;
        min-width: 0;
        font-size: 12px;
      }

      .status__count {
        font-weight: 500;
        color: var(--ink);
        white-space: nowrap;
      }

      .status__totals {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        overflow: hidden;
        font: 400 11.5px/1 var(--mono);
        color: var(--muted);
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      .status__totals .arrow {
        color: var(--line-2);
      }

      .status__totals .saved {
        padding: 2px 5px;
        border-radius: 4px;
        background: var(--lime-soft);
        color: var(--lime-ink);
        font-weight: 500;
      }

      .status__totals .larger {
        padding: 2px 5px;
        border-radius: 4px;
        background: var(--danger-soft);
        color: var(--danger);
        font-weight: 500;
      }

      .status__totals .failed {
        color: var(--danger);
      }

      .status__actions {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-left: auto;
      }

      @media (max-width: 780px) {
        .status {
          flex-wrap: wrap;
          gap: 8px 12px;
          padding: 10px;
        }

        .status__totals .arrow,
        .status__totals .total-out {
          display: none;
        }

        /* One line only: the numbers keep their space and the running count
           gives way first. */
        .status__summary {
          flex: 1 1 100%;
          flex-wrap: nowrap;
        }

        .status__count {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .status__count .count__word {
          display: none;
        }

        .status__totals {
          flex: 0 0 auto;
        }

        .status__actions {
          width: 100%;
          margin-left: 0;
        }

        .status__actions .btn {
          flex: 1;
          justify-content: center;
        }

        .status__actions .btn--icon {
          flex: 0 0 auto;
        }
      }
    `,
  ]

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
    const t = (key: string, vars?: Record<string, unknown>) => this.i18n.t(key, vars)
    const queue = this.queue
    const items = queue.items
    const done = items.filter((item) => item.state === 'done')
    const stale = done.filter((item) => item.stale)
    const working = items.filter((item) => item.state === 'working').length
    const failed = items.filter((item) => item.state === 'error').length

    // "compressed" is the word that gives way first when the bar is narrow;
    // the running and failed counts stay.
    const complete = done.length === items.length
    const counts = `${working ? t('running', { n: working }) : ''}${failed ? t('failedCount', { n: failed }) : ''}`
    const countText = t('countBase', {
      n: items.length,
      done: done.length,
      total: items.length,
      complete,
    })
    const wordText = t('countWord', { done: done.length, complete })

    return html`
      <div class="status">
        <div class="status__summary" aria-live="polite">
          <span class="status__count">
            ${
              items.length === 0
                ? t('empty')
                : html`<span>${countText}</span><span class="count__word">${wordText}</span
                    ><span>${counts}</span>`
            }
          </span>
          <span class="status__totals">${this.totals(done, failed, items.length)}</span>
        </div>
        <div class="status__actions">
          <button
            class="btn btn--lime"
            type="button"
            ?hidden=${stale.length === 0}
            @click=${() => this.queue.retryStale()}
          >
            ${icon('refresh', 'icon')}
            <span>${t('reapplyTo', { n: stale.length })}</span>
          </button>
          <button
            class="btn btn--ink"
            type="button"
            ?disabled=${!done.length || queue.zipping}
            @click=${() => this.queue.downloadAll()}
          >
            ${icon('download', 'icon')}
            <span>${queue.packing ? t('packing', queue.packing) : t('downloadAll')}</span>
          </button>
          <button
            class="btn btn--soft btn--icon"
            type="button"
            ?disabled=${!items.length || queue.zipping}
            aria-label=${t('clear')}
            title=${t('clear')}
            @click=${() => this.queue.clear()}
          >
            ${icon('broom', 'icon')}
          </button>
        </div>
      </div>
    `
  }

  private totals(done: Queue['items'], failed: number, total: number) {
    const t = (key: string, vars?: Record<string, unknown>) => this.i18n.t(key, vars)
    const parts: TotalsPart[] = []

    const totalIn = done.reduce((sum, item) => sum + item.size, 0)
    const totalOut = done.reduce((sum, item) => sum + (item.result?.blob.size ?? 0), 0)

    if (done.length && totalIn !== totalOut) {
      // A few re-encodes end up heavier than the file they replaced; the
      // totals have to say so instead of claiming a saving.
      const diff = totalIn - totalOut
      const percent = percentValue(diff, totalIn)
      parts.push({ text: formatBytes(totalIn) })
      parts.push({ text: '→', className: 'arrow' })
      parts.push({ text: formatBytes(totalOut), className: 'total-out' })
      parts.push({ text: `· ${percentLabel(percent)}`, className: diff > 0 ? 'saved' : 'larger' })
    } else if (done.length) {
      parts.push({ text: formatBytes(totalIn) })
      parts.push({ text: t('withinTarget'), className: 'saved' })
    } else if (failed === total && total > 0) {
      parts.push({ text: t('couldNotRead', { n: failed }), className: 'failed' })
    } else if (total > 0) {
      parts.push({ text: t('waiting') })
    }

    return parts.map((part) => html`<span class=${part.className ?? ''}>${part.text}</span>`)
  }

  private bind(): void {
    if (!this.off && this.queue) this.off = this.queue.subscribe(() => this.requestUpdate())
    if (!this.offI18n && this.i18n) this.offI18n = this.i18n.subscribe(() => this.requestUpdate())
  }
}

customElements.define('queue-status', QueueStatus)
