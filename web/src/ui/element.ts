import { SignalWatcher } from '@lit-labs/signals'
import { updateWhenLocaleChanges } from '@lit/localize'
import { LitElement } from 'lit'

/** What the page's elements are made of: they render again when a signal they
    read changes, and when a new locale has finished loading. */
export class AppElement extends SignalWatcher(LitElement) {
  constructor() {
    super()
    updateWhenLocaleChanges(this)
  }
}
