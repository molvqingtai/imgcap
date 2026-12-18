import { describe, expect, it } from 'vitest'
import { resolveLocale, setLocale } from '../../web/src/i18n/locale'
import { allLocales } from '../../web/src/i18n/locales'
import { strings } from '../../web/src/i18n/strings'

describe('ImgCap localization', () => {
  it.each([
    ['zh', 'zh-CN'],
    ['zh-SG', 'zh-CN'],
    ['zh-TW', 'zh-TW'],
    ['zh-HK', 'zh-TW'],
    ['zh-MO', 'zh-TW'],
    ['zh-Hans-HK', 'zh-CN'],
    ['zh-Hant-CN', 'zh-TW'],
    ['pt', 'pt-BR'],
    ['pt-PT', 'pt-BR'],
    ['es-419', 'es'],
    ['fr-CA', 'fr'],
    ['de-AT', 'de'],
  ])('matches %s to %s', (tag, expected) => {
    expect(resolveLocale([tag], null)).toBe(expected)
  })

  it('prefers a saved language, including the legacy Chinese preference', () => {
    expect(resolveLocale(['fr'], 'zh')).toBe('zh-CN')
    for (const locale of allLocales) expect(resolveLocale(['ja'], locale)).toBe(locale)
  })

  it('tries supported languages in order and falls back to English', () => {
    expect(resolveLocale(['invalid_tag', 'nl', 'ko-KR', 'en'], 'old')).toBe('ko')
    expect(resolveLocale(['en-US', 'fr'], null)).toBe('en')
    expect(resolveLocale(['zhx', 'nl'], null)).toBe('en')
    expect(resolveLocale([], null)).toBe('en')
  })

  it('loads each language and preserves counts and dimensions', async () => {
    const titles = new Set<string>()
    for (const locale of allLocales) {
      expect(resolveLocale([locale], null)).toBe(locale)
      await setLocale(locale)
      titles.add(strings.title())
      expect(strings.countImages(7)).toContain('7')
      expect(strings.packing(2, 9)).toContain('2/9')
      expect(strings.metaFrom(123, 456)).toContain('123×456')
    }
    await setLocale('en')
    expect(titles.size).toBe(allLocales.length)
  })
})
