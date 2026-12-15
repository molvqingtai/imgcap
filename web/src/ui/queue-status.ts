import '@m3e/web/button'
import '@m3e/web/icon-button'
import { ContextConsumer } from '@lit/context'
import { css, html } from 'lit'
import { formatBytes, percentLabel, percentValue } from '../core/format'
import { strings } from '../i18n/strings'
import { queueContext } from './context'
import { AppElement } from './element'
import { icon, iconIn } from './icons'
import { reset } from './styles'

interface TotalsPart {
  text: string
  className?: string
}

/** The bar at the foot of the queue: how much, how far, and the two buttons. */
export class QueueStatus extends AppElement {
  static styles = [
    reset,
    css`
      :host {
        display: block;
      }

      .status {
        display: flex;
        align-items: center;
        gap: 16px;
        min-height: 72px;
        padding: 12px 16px 12px 24px;
        border-top: 1px solid color-mix(in srgb, var(--outline-variant) 55%, transparent);
        background: var(--surface-container-low);
      }

      .status__summary {
        display: flex;
        align-items: baseline;
        gap: 12px;
        min-width: 0;
      }

      .status__count {
        display: inline-flex;
        align-items: baseline;
        gap: 6px;
        color: var(--on-surface);
        font: var(--type-title-small);
        white-space: nowrap;
      }

      .status__count .count__word {
        color: var(--on-surface-variant);
        font: var(--type-body-medium);
      }

      .status__count > span:last-child {
        color: var(--on-surface-variant);
        font: var(--type-body-medium);
      }

      .status__totals {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        overflow: hidden;
        color: var(--on-surface-variant);
        font: 400 12px/16px var(--mono);
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      .status__totals .arrow {
        color: var(--outline);
      }

      .status__totals .saved {
        padding: 4px 8px;
        border-radius: var(--shape-sm);
        background: var(--primary-container);
        color: var(--on-primary-container);
        font-weight: 500;
      }

      .status__totals .larger {
        padding: 4px 8px;
        border-radius: var(--shape-sm);
        background: var(--error-container);
        color: var(--on-error-container);
        font-weight: 500;
      }

      .status__totals .failed {
        color: var(--error);
      }

      .status__actions {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-left: auto;
      }

      .status__actions m3e-button {
        --m3e-button-leading-space: 20px;
        --m3e-button-trailing-space: 20px;
      }

      @media (max-width: 780px) {
        .status {
          flex-wrap: wrap;
          gap: 10px 12px;
          padding: 12px 14px;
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

        .status__actions m3e-button {
          flex: 1;
          --m3e-button-leading-space: 12px;
          --m3e-button-trailing-space: 12px;
        }

        .status__actions m3e-icon-button {
          flex: 0 0 auto;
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
          <m3e-button
            class="btn--lime"
            variant="tonal"
            ?hidden=${stale.length === 0}
            @click=${() => queue.retryStale()}
          >
            ${iconIn('refresh', 'icon')}
            <span>${strings.reapplyTo(stale.length)}</span>
          </m3e-button>
          <m3e-button
            class="btn--ink"
            variant="filled"
            ?disabled=${!done.length || queue.zipping.get()}
            @click=${() => queue.downloadAll()}
          >
            ${iconIn('download', 'icon')}
            <span
              >${packing ? strings.packing(packing.done, packing.total) : strings.downloadAll()}</span
            >
          </m3e-button>
          <m3e-icon-button
            class="btn--soft btn--icon"
            variant="outlined"
            ?disabled=${!items.length || queue.zipping.get()}
            aria-label=${strings.clear()}
            title=${strings.clear()}
            @click=${() => queue.clear()}
          >
            ${icon('broom')}
          </m3e-icon-button>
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
