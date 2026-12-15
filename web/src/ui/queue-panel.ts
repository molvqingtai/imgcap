import { LitElement, css, html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { I18n } from '../core/i18n'
import type { Queue } from '../core/queue'
import './drop-zone'
import type { DropZone } from './drop-zone'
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
export class QueuePanel extends LitElement {
  static properties = {
    queue: { attribute: false },
    i18n: { attribute: false }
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
    `
  ]

  queue!: Queue
  i18n!: I18n

  private off?: () => void
  private offI18n?: () => void
  private ids = new Set<number>()
  private transition: ViewTransition | null = null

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
    const items = this.queue.items
    const empty = items.length === 0
    if (this.hasAttribute('empty') !== empty) this.toggleAttribute('empty', empty)

    return html`
      ${empty
        ? html`<drop-zone .i18n=${this.i18n}></drop-zone>`
        : nothing}
      <ul class="list" role="list" aria-label=${this.i18n.t('queue')} ?hidden=${empty}>
        ${repeat(
          items,
          (item) => item.id,
          (item) => html`
            <item-row
              role="listitem"
              .item=${item}
              .queue=${this.queue}
              .i18n=${this.i18n}
            ></item-row>
          `
        )}
      </ul>
      <queue-status .queue=${this.queue} .i18n=${this.i18n}></queue-status>
    `
  }

  focusPicker(): void {
    this.renderRoot.querySelector<DropZone>('drop-zone')?.focusPicker()
  }

  private get listEl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('.list')
  }

  private bind(): void {
    if (!this.off && this.queue) this.off = this.queue.subscribe(this.onQueueChange)
    if (!this.offI18n && this.i18n) this.offI18n = this.i18n.subscribe(() => this.requestUpdate())
  }

  private onQueueChange = (): void => {
    const ids = new Set(this.queue.items.map((item) => item.id))
    const added = [...ids].some((id) => !this.ids.has(id))
    const removed = [...this.ids].some((id) => !ids.has(id))

    if ((added || removed) && document.startViewTransition) {
      this.transition = document.startViewTransition(async () => {
        await this.commit()
        this.ids = ids
      })
      const transition = this.transition
      /* A newer transition cancels this one; nothing to do but stay quiet. */
      transition.ready.catch(() => {})
      transition.finished
        .catch(() => {})
        .then(() => {
          if (this.transition !== transition) return
          this.transition = null
          nameRows(this.listEl)
        })
    } else {
      this.ids = ids
      this.requestUpdate()
    }
  }

  private async commit(): Promise<void> {
    nameRows(this.listEl)
    this.requestUpdate()
    await this.updateComplete
    nameRows(this.listEl)
  }
}

customElements.define('queue-panel', QueuePanel)