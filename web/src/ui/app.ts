import { LitElement, css, html } from 'lit'
import { I18n } from '../core/i18n'
import { Queue } from '../core/queue'
import { Settings } from '../core/settings'
import './app-bar'
import './compare-dialog'
import type { CompareDialog } from './compare-dialog'
import './drag-veil'
import './queue-panel'
import type { QueuePanel } from './queue-panel'
import './settings-bar'
import { controls, reset, visuallyHidden } from './styles'
import './toast-region'
import type { ToastRegion } from './toast-region'

/** The page: owns the store, wires the pieces, and listens for files. */
export class ImgcapApp extends LitElement {
  static properties = {
    dragging: { state: true },
  }

  static styles = [
    reset,
    controls,
    visuallyHidden,
    css`
      :host {
        display: grid;
        /* minmax(0, ...) keeps one long line from widening the whole page. */
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto auto minmax(0, 1fr) auto;
        /* The smallest viewport, so a browser that keeps its toolbars on screen
           never paints them over the status bar or the footer. */
        height: 100dvh;
        height: 100svh;
      }

      .skip {
        position: absolute;
        top: 8px;
        left: 8px;
        z-index: 100;
        padding: 8px 12px;
        border: 0;
        background: var(--ink);
        color: #fff;
        border-radius: var(--r-sm);
        font-size: 13px;
        text-decoration: none;
        cursor: pointer;
        transform: translateY(-160%);
      }

      .skip:focus {
        transform: none;
      }

      .app {
        display: flex;
        align-items: stretch;
        min-height: 0;
        width: min(var(--shell), 100% - 32px);
        margin-inline: auto;
        padding: 12px 0 16px;
      }

      .foot {
        width: min(var(--shell), 100% - 32px);
        margin-inline: auto;
        padding: 0 0 10px;
        font-size: 11px;
        color: var(--muted);
        text-align: center;
      }

      @media (max-width: 780px) {
        .app {
          padding: 10px 0;
        }

        .foot {
          padding: 0 0 8px;
          padding-bottom: calc(8px + env(safe-area-inset-bottom));
        }

        .app,
        .foot {
          width: min(var(--shell), 100% - 20px);
        }
      }
    `,
  ]

  dragging = false

  private i18n = new I18n()
  private settings = new Settings()
  private queue!: Queue

  private depth = 0
  private offI18n?: () => void
  private offSettings?: () => void

  constructor() {
    super()
    const toasts = () => this.renderRoot.querySelector<ToastRegion>('toast-region')
    this.queue = new Queue(this.settings, this.i18n, {
      toast: (message, tone) => toasts()?.push(message, tone),
    })
  }

  connectedCallback(): void {
    super.connectedCallback()
    this.offI18n = this.i18n.subscribe(() => this.requestUpdate())
    this.offSettings = this.settings.subscribe(() => this.queue.markStale())

    window.addEventListener('dragenter', this.onDragEnter)
    window.addEventListener('dragover', this.onDragOver)
    window.addEventListener('dragleave', this.onDragLeave)
    window.addEventListener('drop', this.onDrop)
    window.addEventListener('paste', this.onPaste)
    window.addEventListener('pagehide', this.onPageHide)
  }

  disconnectedCallback(): void {
    this.offI18n?.()
    this.offSettings?.()
    window.removeEventListener('dragenter', this.onDragEnter)
    window.removeEventListener('dragover', this.onDragOver)
    window.removeEventListener('dragleave', this.onDragLeave)
    window.removeEventListener('drop', this.onDrop)
    window.removeEventListener('paste', this.onPaste)
    window.removeEventListener('pagehide', this.onPageHide)
    super.disconnectedCallback()
  }

  render() {
    return html`
      <button class="skip" type="button" @click=${this.skipToPicker}>${this.i18n.t('skip')}</button>
      <app-bar .i18n=${this.i18n}></app-bar>
      <settings-bar
        .settings=${this.settings}
        .i18n=${this.i18n}
        @add-request=${this.openFiles}
      ></settings-bar>
      <main class="app">
        <queue-panel
          .queue=${this.queue}
          .i18n=${this.i18n}
          @add-request=${this.openFiles}
          @compare-request=${this.onCompare}
        ></queue-panel>
      </main>
      <footer class="foot">${this.i18n.t('foot')}</footer>
      <compare-dialog .queue=${this.queue} .i18n=${this.i18n}></compare-dialog>
      <toast-region></toast-region>
      <drag-veil ?active=${this.dragging} .i18n=${this.i18n}></drag-veil>
      <input
        class="visually-hidden"
        type="file"
        accept="image/*"
        multiple
        tabindex="-1"
        @change=${this.onPicked}
      />
    `
  }

  private get fileInput(): HTMLInputElement | null {
    return this.renderRoot.querySelector<HTMLInputElement>('input[type="file"]')
  }

  private openFiles = (): void => {
    this.fileInput?.click()
  }

  private onPicked = (event: Event): void => {
    const input = event.target as HTMLInputElement
    this.queue.addFiles(input.files)
    input.value = ''
  }

  private skipToPicker = (): void => {
    this.renderRoot.querySelector<QueuePanel>('queue-panel')?.focusPicker()
  }

  private onCompare = (event: CustomEvent<{ item: unknown }>): void => {
    const dialog = this.renderRoot.querySelector<CompareDialog>('compare-dialog')
    void dialog?.open(event.detail.item as never)
  }

  private hasFilesType = (event: DragEvent): boolean =>
    Array.from(event.dataTransfer?.types || []).includes('Files')

  private onDragEnter = (event: DragEvent): void => {
    if (!this.hasFilesType(event)) return
    event.preventDefault()
    this.depth++
    this.dragging = true
  }

  private onDragOver = (event: DragEvent): void => {
    if (!this.dragging) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  }

  private onDragLeave = (event: DragEvent): void => {
    if (!this.dragging) return
    event.preventDefault()
    this.depth = Math.max(0, this.depth - 1)
    if (this.depth === 0) this.dragging = false
  }

  private onDrop = (event: DragEvent): void => {
    if (!this.hasFilesType(event)) return
    event.preventDefault()
    this.dragging = false
    this.depth = 0
    this.queue.addFiles(event.dataTransfer?.files)
  }

  private onPaste = (event: ClipboardEvent): void => {
    const files = Array.from(event.clipboardData?.files || [])
    if (!files.length) return
    event.preventDefault()
    this.queue.addFiles(files)
  }

  private onPageHide = (): void => {
    this.queue.terminate()
  }
}

customElements.define('imgcap-app', ImgcapApp)
