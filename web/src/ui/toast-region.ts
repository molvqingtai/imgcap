import { LitElement, css, html } from 'lit'
import { reset } from './styles'

interface Toast {
  id: number
  message: string
  tone: string
  leaving: boolean
}

/** Short notes at the foot of the screen: duplicates skipped, a zip packed. */
export class ToastRegion extends LitElement {
  static properties = {
    toasts: { state: true },
  }

  static styles = [
    reset,
    css`
      .toasts {
        position: fixed;
        bottom: 20px;
        left: 50%;
        z-index: 60;
        display: grid;
        gap: 8px;
        justify-items: center;
        transform: translateX(-50%);
        pointer-events: none;
      }

      .toast {
        padding: 9px 14px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        box-shadow: var(--shadow-2);
        font-size: 12.5px;
        color: var(--ink);
        animation: toast-in 0.18s ease-out;
        transition: opacity 0.22s ease;
      }

      .toast.is-leaving {
        opacity: 0;
      }

      @keyframes toast-in {
        from {
          opacity: 0;
          transform: translateY(6px);
        }
      }
    `,
  ]

  toasts: Toast[] = []

  private seq = 0

  push(message: string, tone = 'info', duration = 4600): void {
    const id = ++this.seq
    this.toasts = [...this.toasts, { id, message, tone, leaving: false }]
    setTimeout(() => {
      /* `leaving` gets its own state so the fade can run before the drop. */
      this.toasts = this.toasts.map((toast) =>
        toast.id === id ? { ...toast, leaving: true } : toast,
      )
      setTimeout(() => {
        this.toasts = this.toasts.filter((toast) => toast.id !== id)
      }, 240)
    }, duration)
  }

  render() {
    return html`
      <div class="toasts" aria-live="polite" aria-atomic="false">
        ${this.toasts.map(
          (toast) => html`
            <div
              class="toast ${toast.tone === 'info' ? '' : `toast--${toast.tone}`} ${toast.leaving ? 'is-leaving' : ''}"
            >
              ${toast.message}
            </div>
          `,
        )}
      </div>
    `
  }
}

customElements.define('toast-region', ToastRegion)
