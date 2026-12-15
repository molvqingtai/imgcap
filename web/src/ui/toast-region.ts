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
        bottom: 24px;
        left: 50%;
        z-index: 60;
        display: grid;
        gap: 8px;
        justify-items: center;
        width: max-content;
        max-width: calc(100vw - 32px);
        transform: translateX(-50%);
        pointer-events: none;
      }

      .toast {
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: 100%;
        padding: 14px 18px;
        border-radius: var(--shape-md);
        background: var(--inverse-surface);
        color: var(--inverse-on-surface);
        box-shadow: var(--elev-3);
        font: var(--type-body-medium);
        letter-spacing: 0.25px;
        animation: toast-in 0.24s var(--ease-emphasized);
        transition:
          opacity 0.2s var(--ease-standard),
          transform 0.2s var(--ease-standard);
      }

      .toast::before {
        content: '';
        flex: none;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--inverse-primary);
      }

      .toast--warn::before {
        background: var(--primary-container);
      }

      .toast--error::before {
        background: var(--error-container);
      }

      .toast.is-leaving {
        opacity: 0;
        transform: translateY(8px);
      }

      @keyframes toast-in {
        from {
          opacity: 0;
          transform: translateY(14px) scale(0.96);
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
