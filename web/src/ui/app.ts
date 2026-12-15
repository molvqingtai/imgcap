import { ContextProvider } from '@lit/context'
import { css, html } from 'lit'
import { Queue } from '../core/queue'
import { Settings } from '../core/settings'
import { strings } from '../i18n/strings'
import './app-bar'
import './compare-dialog'
import type { CompareDialog } from './compare-dialog'
import { queueContext, settingsContext } from './context'
import './drag-veil'
import { AppElement } from './element'
import './queue-panel'
import type { QueuePanel } from './queue-panel'
import './settings-bar'
import type { AppEvent } from './events'
import { controls, reset, visuallyHidden } from './styles'
import './toast-region'
import type { ToastRegion } from './toast-region'

/** The page: owns the stores, wires the pieces, and listens for files. */
export class ImgcapApp extends AppElement {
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
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto minmax(0, 1fr) auto;
        /* The smallest viewport, so a browser that keeps its toolbars on screen
           never paints them over the footer. */
        height: 100dvh;
        height: 100svh;
      }

      .skip {
        position: absolute;
        top: 8px;
        left: 8px;
        z-index: 100;
        padding: 10px 18px;
        border: 0;
        border-radius: var(--shape-full);
        background: var(--primary);
        color: var(--on-primary);
        font: var(--type-label-large);
        text-decoration: none;
        cursor: pointer;
        box-shadow: var(--elev-2);
        transform: translateY(-180%);
        transition: transform 0.18s var(--ease-emphasized);
      }

      .skip:focus {
        transform: none;
      }

      .app {
        display: grid;
        grid-template-columns: 348px minmax(0, 1fr);
        align-items: stretch;
        gap: 20px;
        min-height: 0;
        width: min(var(--shell), 100% - 48px);
        margin-inline: auto;
        padding: 8px 0 20px;
      }

      settings-bar {
        display: block;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: thin;
        scrollbar-color: var(--outline-variant) transparent;
      }

      .foot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 4px 10px;
        width: min(var(--shell), 100% - 48px);
        margin-inline: auto;
        padding: 0 0 16px;
        font: var(--type-body-small);
        color: var(--on-surface-variant);
        text-align: center;
      }

      .foot__credit {
        color: var(--outline);
      }

      @media (max-width: 940px) {
        :host {
          height: auto;
          min-height: 100svh;
          grid-template-rows: auto auto auto;
        }

        .app {
          grid-template-columns: minmax(0, 1fr);
          gap: 12px;
          width: min(var(--shell), 100% - 24px);
          padding: 8px 0 16px;
        }

        settings-bar {
          overflow: visible;
        }

        queue-panel {
          height: min(62svh, 540px);
          min-height: 380px;
        }

        .foot {
          width: min(var(--shell), 100% - 24px);
          padding: 0 0 14px;
          padding-bottom: calc(14px + env(safe-area-inset-bottom));
        }
      }
    `,
  ]

  dragging = false

  private settings = new Settings()

  private queue = new Queue(this.settings, {
    toast: (message, tone) =>
      this.renderRoot.querySelector<ToastRegion>('toast-region')?.push(message, tone),
  })

  private depth = 0

  constructor() {
    super()
    /* Both stores are provided from here, so the elements below reach them
       through the context protocol instead of being handed down. */
    new ContextProvider(this, { context: settingsContext, initialValue: this.settings })
    new ContextProvider(this, { context: queueContext, initialValue: this.queue })
  }

  connectedCallback(): void {
    super.connectedCallback()

    window.addEventListener('dragenter', this.onDragEnter)
    window.addEventListener('dragover', this.onDragOver)
    window.addEventListener('dragleave', this.onDragLeave)
    window.addEventListener('drop', this.onDrop)
    window.addEventListener('paste', this.onPaste)
    window.addEventListener('pagehide', this.onPageHide)
  }

  disconnectedCallback(): void {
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
      <button class="skip" type="button" @click=${this.skipToPicker}>${strings.skip()}</button>
      <app-bar></app-bar>
      <main class="app">
        <settings-bar @add-request=${this.openFiles}></settings-bar>
        <queue-panel
          @add-request=${this.openFiles}
          @compare-request=${this.onCompare}
        ></queue-panel>
      </main>
      <footer class="foot">
        <span>${strings.foot()}</span><span class="foot__credit">by molvqingtai</span>
      </footer>
      <compare-dialog></compare-dialog>
      <toast-region></toast-region>
      <drag-veil ?active=${this.dragging}></drag-veil>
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

  private onCompare = (event: AppEvent<'compare-request'>): void => {
    const dialog = this.renderRoot.querySelector<CompareDialog>('compare-dialog')
    void dialog?.open(event.detail.item)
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
    const files = event.clipboardData?.files
    if (!files?.length) return
    event.preventDefault()
    this.queue.addFiles(files)
  }

  private onPageHide = (): void => {
    this.queue.terminate()
  }
}

customElements.define('imgcap-app', ImgcapApp)
