import type { Item } from '../core/types'

export interface EventDetails {
  pick: { value: string }
  'add-request': undefined
  'compare-request': { item: Item }
}

export type AppEvent<K extends keyof EventDetails> = CustomEvent<EventDetails[K]>

/** Sends one of the app's events up through the shadow roots around it. */
export function emit<K extends keyof EventDetails>(
  target: EventTarget,
  name: K,
  detail: EventDetails[K],
): void {
  target.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
}
