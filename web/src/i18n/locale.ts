import { configureLocalization, LOCALE_STATUS_EVENT, type LocaleModule } from '@lit/localize'
import { allLocales, sourceLocale, targetLocales } from './locales'
import { strings } from './strings'

export type Locale = (typeof allLocales)[number]
type TargetLocale = (typeof targetLocales)[number]

const STORAGE_KEY = 'imgcap.lang.v1'

/* The translations are split out of the page bundle; English needs no load. */
const loaders: Record<TargetLocale, () => Promise<LocaleModule>> = {
  'zh-CN': () => import('./locales/zh-CN'),
  'zh-TW': () => import('./locales/zh-TW'),
  ja: () => import('./locales/ja'),
  ko: () => import('./locales/ko'),
  es: () => import('./locales/es'),
  'pt-BR': () => import('./locales/pt-BR'),
  fr: () => import('./locales/fr'),
  de: () => import('./locales/de'),
  it: () => import('./locales/it'),
  ru: () => import('./locales/ru'),
  id: () => import('./locales/id'),
  vi: () => import('./locales/vi'),
}

export const { getLocale, setLocale } = configureLocalization({
  sourceLocale,
  targetLocales,
  loadLocale: (locale) => loaders[locale as TargetLocale](),
})

const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (allLocales as readonly string[]).includes(value)

function storedLocale(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/** Respect a saved choice first, including the old bare Chinese language code. */
export function resolveLocale(tags: readonly string[], stored: string | null): Locale {
  if (stored === 'zh') return 'zh-CN'
  if (isLocale(stored)) return stored

  for (const tag of tags) {
    try {
      const locale = new Intl.Locale(tag)
      if (locale.language === 'zh') {
        return locale.maximize().script === 'Hant' ? 'zh-TW' : 'zh-CN'
      }
      if (locale.language === 'pt') return 'pt-BR'
      if (isLocale(locale.language)) return locale.language
    } catch {
      // Ignore invalid tags and try the next preferred language.
    }
  }
  return sourceLocale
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
  const tags = navigator.languages?.length ? navigator.languages : [navigator.language]
  await setLocale(resolveLocale(tags, storedLocale()))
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
