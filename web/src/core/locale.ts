import { configureLocalization, LOCALE_STATUS_EVENT } from '@lit/localize'
import { allLocales, sourceLocale, targetLocales } from '../generated/locale-codes'
import { strings } from './strings'

export type Locale = (typeof allLocales)[number]
type TargetLocale = (typeof targetLocales)[number]

const STORAGE_KEY = 'imgcap.lang.v1'

/* The translations are split out of the page bundle; English needs no load. */
const loaders: Record<TargetLocale, () => Promise<unknown>> = {
  'zh-CN': () => import('../generated/locales/zh-CN'),
  ja: () => import('../generated/locales/ja'),
}

export const { getLocale, setLocale } = configureLocalization({
  sourceLocale,
  targetLocales,
  loadLocale: (locale) => loaders[locale as TargetLocale]() as never,
})

const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (allLocales as readonly string[]).includes(value)

/** Stored choice, else the browser's preference, else English. */
function detect(): Locale {
  try {
    // Earlier versions stored the bare language.
    const stored = localStorage.getItem(STORAGE_KEY)
    const saved = stored === 'zh' ? 'zh-CN' : stored
    if (isLocale(saved)) return saved
  } catch {
    /* private mode */
  }

  const tags = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const tag of tags) {
    const lower = String(tag || '').toLowerCase()
    if (lower.startsWith('zh')) return 'zh-CN'
    if (lower.startsWith('ja')) return 'ja'
    if (lower.startsWith('en')) return 'en'
  }
  return 'en'
}

/* The page's own language and title follow whatever locale finished loading. */
function applyDocument(): void {
  document.documentElement.lang = getLocale()
  document.title = strings.title()
}

/** Picks the first locale; resolves once its strings are in place. */
export async function startLocale(): Promise<void> {
  window.addEventListener(LOCALE_STATUS_EVENT, (event) => {
    if (event.detail.status === 'ready') applyDocument()
  })
  await setLocale(detect())
  applyDocument()
}

/** What the language picker calls; remembered for the next visit. */
export function changeLocale(locale: string): void {
  if (!isLocale(locale)) return
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    /* private mode */
  }
  void setLocale(locale)
}
