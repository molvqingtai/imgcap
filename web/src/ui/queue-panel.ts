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

/* Row names are only handed out while a transition runs: a named element is
   isolated into its own transition group, and doing that to every row of a
   long scrolling list costs the compositor on every frame. */
function nameRows(list: HTMLElement | null): void {
  if (!list) return
  for (const node of list.children) {
    ;(node as HTMLElement).style.viewTransitionName = `item-${node.getAttribute('data-id')}`
  }
}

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
        border-radius: var(--shape-2xl);
        background: var(--surface-container-lowest);
        box-shadow: var(--elev-1);
        overflow: hidden;
      }

      :host([empty]) {
        background: var(--surface-container-low);
        box-shadow: none;
      }

      .queue__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 20px 24px 8px;
      }

      .queue__title {
        margin: 0;
        color: var(--on-surface);
        font: var(--type-title-large);
        letter-spacing: -0.2px;
      }

      .list {
        flex: 1;
        min-height: 0;
        margin: 0;
        padding: 4px 0 8px;
        overflow-y: auto;
        overscroll-behavior: contain;
        list-style: none;
        scrollbar-width: thin;
        scrollbar-color: var(--outline-variant) transparent;
      }

      .list::-webkit-scrollbar {
        width: 10px;
      }

      .list::-webkit-scrollbar-thumb {
        background: var(--outline-variant);
        border: 3px solid transparent;
        border-radius: 8px;
        background-clip: padding-box;
      }
    `,
  ]

  empty = false

  private queue = new ContextConsumer(this, { context: queueContext, subscribe: true })
  private ids = new Set<number>()
  private transition: ViewTransition | null = null

  willUpdate(): void {
    const empty = (this.queue.value?.rows.get() ?? []).length === 0
    if (this.empty !== empty) this.empty = empty
  }

  render() {
    const rows = this.queue.value?.rows.get() ?? []
    const empty = rows.length === 0

    return html`
      ${
        empty
          ? html`<drop-zone></drop-zone>`
          : html`<div class="queue__head"><h2 class="queue__title">${strings.queue()}</h2></div>`
      }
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
      ${empty ? nothing : html`<queue-status></queue-status>`}
    `
  }

  /* Rows come and go with a view transition so the eye can follow which one
     left; the ids tell whether this render is such a change. */
  updated(): void {
    const rows = this.queue.value?.rows.get() ?? []
    const ids = new Set(rows.map((row) => row.item.id))
    const changed = ids.size !== this.ids.size || [...ids].some((id) => !this.ids.has(id))
    if (!changed) return
    this.ids = ids
    if (!document.startViewTransition) return

    const transition = document.startViewTransition(async () => {
      await this.commit()
    })
    transition.ready.catch(() => {})
    transition.finished
      .catch(() => {})
      .then(() => {
        if (this.transition !== transition) return
        this.transition = null
        nameRows(this.listEl)
      })
  }

  focusPicker(): void {
    this.renderRoot.querySelector<DropZone>('drop-zone')?.focusPicker()
  }

  private get listEl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('.list')
  }

  private async commit(): Promise<void> {
    nameRows(this.listEl)
    this.requestUpdate()
    await this.updateComplete
    nameRows(this.listEl)
  }
}

customElements.define('queue-panel', QueuePanel)
