import { M3eSnackbar } from '@m3e/web/snackbar'
import { LitElement } from 'lit'

/** Short notes at the foot of the screen: duplicates skipped, a zip packed.
    The M3E snackbar service owns the element and its enter/exit motion. */
export class ToastRegion extends LitElement {
  push(message: string, _tone = 'info', duration = 4600): void {
    M3eSnackbar.open(message, { duration })
  }
}

customElements.define('toast-region', ToastRegion)
