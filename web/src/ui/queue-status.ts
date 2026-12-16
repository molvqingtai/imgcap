import { ContextConsumer } from '@lit/context'
import { css, html } from 'lit'
import { formatBytes, percentLabel, percentValue } from '../core/format'
import { strings } from '../i18n/strings'
import { queueContext } from './context'
import { AppElement } from './element'
import { icon } from './icons'
import { controls, reset } from './styles'

interface TotalsPart {
  text: string
  className?: string
}

/** The bar at the foot of the queue: how much, how far, and the two buttons. */
export class QueueStatus extends AppElement {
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
          flex-wrap: nowrap;
          gap: 8px;
          padding: 10px;
        }

        .status__totals .arrow,
        .status__totals .total-out {
          display: none;
        }

        /* One line only: the numbers keep their space and the running count
           gives way first. */
        .status__summary {
          flex: 1 1 auto;
          min-width: 0;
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
          flex: 0 0 auto;
          width: auto;
          margin-left: auto;
        }

        .status__actions .btn {
          flex: 0 0 auto;
          justify-content: center;
        }

        /* The download action is icon-only on narrow screens so the summary
           and both actions keep to a single line. */
        .status__download {
          width: 32px;
          padding: 0;
        }

        .status__download .icon {
          width: 20px;
          height: 20px;
        }

        .status__download .status__label {
          display: none;
        }
      }
    `,
  ]

  private queue = new ContextConsumer(this, { context: queueContext, subscribe: true })

  render() {
    const queue = this.queue.value
    if (!queue) return html`<div class="status"></div>`

    const items = queue.items.get()
    const done = items.filter((item) => item.state === 'done')
    const stale = done.filter((item) => queue.status(item) === 'stale')
    const working = items.filter((item) => item.state === 'working').length
    const failed = items.filter((item) => item.state === 'error').length

    // "compressed" is the word that gives way first when the bar is narrow;
    // the running and failed counts stay.
    const complete = done.length === items.length
    const counts = `${working ? strings.running(working) : ''}${failed ? strings.failedCount(failed) : ''}`
    const countText = complete
      ? strings.countImages(items.length)
      : `${done.length}/${items.length}`
    const wordText = complete ? strings.countWordDone(done.length) : strings.countWord()
    const packing = queue.packing.get()

    return html`
      <div class="status">
        <div class="status__summary" aria-live="polite">
          <span class="status__count">
            ${
              items.length === 0
                ? strings.empty()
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
            @click=${() => queue.retryStale()}
          >
            ${icon('refresh', 'icon')}
            <span>${strings.reapplyTo(stale.length)}</span>
          </button>
          <button
            class="btn btn--soft btn--icon"
            type="button"
            ?disabled=${!items.length || queue.zipping.get()}
            aria-label=${strings.clear()}
            title=${strings.clear()}
            @click=${() => queue.clear()}
          >
            ${icon('broom', 'icon')}
          </button>
          <button
            class="btn btn--ink status__download"
            type="button"
            ?disabled=${!done.length || queue.zipping.get()}
            aria-label=${packing ? strings.packing(packing.done, packing.total) : strings.downloadAll()}
            @click=${() => queue.downloadAll()}
          >
            ${icon('download', 'icon')}
            <span class="status__label"
              >${packing ? strings.packing(packing.done, packing.total) : strings.downloadAll()}</span
            >
          </button>
        </div>
      </div>
    `
  }

  private totals(
    done: readonly { size: number; result: { blob: Blob } | null }[],
    failed: number,
    total: number,
  ) {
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
      parts.push({ text: strings.withinTarget(), className: 'saved' })
    } else if (failed === total && total > 0) {
      parts.push({ text: strings.couldNotRead(failed), className: 'failed' })
    } else if (total > 0) {
      parts.push({ text: strings.waiting() })
    }

    return parts.map((part) => html`<span class=${part.className ?? ''}>${part.text}</span>`)
  }
}

customElements.define('queue-status', QueueStatus)
