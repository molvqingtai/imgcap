import { ContextConsumer } from '@lit/context'
import { css, html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { strings } from '../i18n/strings'
import { queueContext } from './context'
import './drop-zone'
import type { DropZone } from './drop-zone'
import { AppElement } from './element'
import './item-row'
import './queue-status'
import { reset } from './styles'

const ROW_MS = 240
const ROW_EASE = 'cubic-bezier(0.2, 0.75, 0.25, 1)'

/** The panel that holds the drop target, the rows and the status bar. */
export class QueuePanel extends AppElement {
  static properties = {
    empty: { state: true, reflect: true },
  }

  static styles = [
    reset,
    css`
      :host {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-height: 0;
        max-height: 100%;
        border: 1px solid var(--line);
        border-radius: var(--r-lg);
        background: var(--surface);
        box-shadow: var(--shadow-1);
        overflow: hidden;
      }

      :host([empty]) {
        border-style: dashed;
        border-color: var(--line-2);
        box-shadow: none;
      }

      .list {
        flex: 1;
        min-height: 0;
        margin: 0;
        padding: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        list-style: none;
        scrollbar-width: thin;
        scrollbar-color: var(--line-2) transparent;
      }

      .list::-webkit-scrollbar {
        width: 10px;
      }

      .list::-webkit-scrollbar-thumb {
        background: var(--line-2);
        border: 3px solid var(--surface);
        border-radius: 8px;
      }
    `,
  ]

  empty = false

  private queue = new ContextConsumer(this, { context: queueContext, subscribe: true })
  private ids = new Set<number>()

  willUpdate(): void {
    const empty = (this.queue.value?.rows.get() ?? []).length === 0
    if (this.empty !== empty) this.empty = empty
  }

  render() {
    const rows = this.queue.value?.rows.get() ?? []
    const empty = rows.length === 0

    return html`
      ${empty ? html`<drop-zone></drop-zone>` : nothing}
      <ul class="list" role="list" aria-label=${strings.queue()} ?hidden=${empty}>
        ${repeat(
          rows,
          (row) => row.item.id,
          (row) =>
            html`<item-row
              role="listitem"
              data-id=${row.item.id}
              .item=${row.item}
              .state=${row.state}
              .retryable=${row.retryable}
            ></item-row>`,
        )}
      </ul>
      <queue-status></queue-status>
    `
  }

  /* Rows come and go with a FLIP animation so the eye can follow which one
     left. View transitions do not capture elements inside shadow roots, so
     the rows are measured before Lit patches the list and animated directly. */
  override scheduleUpdate(): void | Promise<unknown> {
    const rows = this.queue.value?.rows.get() ?? []
    const ids = new Set(rows.map((row) => row.item.id))
    const previousIds = this.ids
    const changed = ids.size !== previousIds.size || [...ids].some((id) => !previousIds.has(id))
    this.ids = ids

    if (!changed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return super.scheduleUpdate()
    }

    const before = new Map<number, { el: HTMLElement; rect: DOMRect; border: string }>()
    const list = this.listEl
    if (list) {
      for (const node of list.children) {
        const el = node as HTMLElement
        el.getAnimations().forEach((animation) => animation.cancel())
        const raw = el.getAttribute('data-id')
        if (raw === null) continue
        const id = Number(raw)
        if (Number.isFinite(id)) {
          before.set(id, {
            el,
            rect: el.getBoundingClientRect(),
            border: getComputedStyle(el).borderBottom,
          })
        }
      }
    }

    const result = super.scheduleUpdate()
    const nextList = this.listEl
    if (!nextList) return result

    for (const node of nextList.children) {
      const el = node as HTMLElement
      const raw = el.getAttribute('data-id')
      if (raw === null) continue
      const id = Number(raw)
      if (!Number.isFinite(id)) continue

      const previous = before.get(id)
      if (!previous) {
        el.animate(
          [
            { opacity: 0, transform: 'translateY(-6px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: ROW_MS, easing: ROW_EASE },
        )
        continue
      }

      const dy = previous.rect.top - el.getBoundingClientRect().top
      if (Math.abs(dy) < 0.5) continue
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], {
        duration: ROW_MS,
        easing: ROW_EASE,
      })
    }

    for (const id of previousIds) {
      if (ids.has(id)) continue
      const previous = before.get(id)
      if (!previous) continue
      const { rect } = previous
      if (rect.bottom <= 0 || rect.top >= innerHeight) continue

      const ghost = previous.el
      ghost.setAttribute('aria-hidden', 'true')
      ghost.style.cssText = [
        'position: fixed',
        `left: ${rect.left}px`,
        `top: ${rect.top}px`,
        `width: ${rect.width}px`,
        `height: ${rect.height}px`,
        'margin: 0',
        `border-bottom: ${previous.border}`,
        'background: var(--surface)',
        'pointer-events: none',
        'z-index: 3',
      ].join(';')
      this.renderRoot.append(ghost)
      const animation = ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: ROW_MS,
        easing: ROW_EASE,
        fill: 'forwards',
      })
      animation.finished.catch(() => {}).finally(() => ghost.remove())
    }

    return result
  }

  focusPicker(): void {
    this.renderRoot.querySelector<DropZone>('drop-zone')?.focusPicker()
  }

  private get listEl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('.list')
  }
}

customElements.define('queue-panel', QueuePanel)
