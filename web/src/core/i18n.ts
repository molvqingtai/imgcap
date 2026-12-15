import { messages } from './messages'
import type { Lang } from './types'

const STORAGE_KEY = 'imgcap.lang.v1'

const LANG_TAGS: Record<Lang, string> = { en: 'en', zh: 'zh-CN', ja: 'ja' }

const isLang = (value: unknown): value is Lang =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(messages, value)

/** Stored choice, else the browser's preference, else English. */
function detectLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isLang(stored)) return stored
  } catch {
    /* private mode */
  }

  const tags = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const tag of tags) {
    const lower = String(tag || '').toLowerCase()
    if (lower.startsWith('zh')) return 'zh'
    if (lower.startsWith('ja')) return 'ja'
    if (lower.startsWith('en')) return 'en'
  }
  return 'en'
}

/** Holds the current language; components subscribe and re-render. */
export class I18n {
  lang: Lang

  private listeners = new Set<() => void>()

  constructor() {
    this.lang = detectLang()
    this.applyDocument()
  }

  t(key: string, vars: Record<string, unknown> = {}): string {
    const value = messages[this.lang]?.[key] ?? messages.en[key] ?? key
    return typeof value === 'function' ? value(vars) : value
  }

  setLang(lang: Lang, { persist = true } = {}): void {
    this.lang = isLang(lang) ? lang : 'en'
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, this.lang)
      } catch {
        /* private mode */
      }
    }
    this.applyDocument()
    for (const listener of this.listeners) listener()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private applyDocument(): void {
    document.documentElement.lang = LANG_TAGS[this.lang]
    document.title = this.t('title')
  }
}
