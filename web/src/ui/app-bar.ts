import { css, html } from 'lit'
import { changeLocale, getLocale, type Locale } from '../i18n/locale'
import { strings } from '../i18n/strings'
import { isExtension } from '../platform'
import { brandMark } from './brand-mark'
import './choice-picker'
import type { PickerOption } from './choice-picker'
import { AppElement } from './element'
import type { AppEvent } from './events'
import { icon } from './icons'
import { controls, reset } from './styles'

const LANGUAGES: (PickerOption & { value: Locale })[] = [
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'zh-CN', label: '简体中文', short: '简中' },
  { value: 'zh-TW', label: '繁體中文', short: '繁中' },
  { value: 'ja', label: '日本語', short: 'JA' },
  { value: 'ko', label: '한국어', short: 'KO' },
  { value: 'es', label: 'Español', short: 'ES' },
  { value: 'pt-BR', label: 'Português (Brasil)', short: 'PT' },
  { value: 'fr', label: 'Français', short: 'FR' },
  { value: 'de', label: 'Deutsch', short: 'DE' },
  { value: 'it', label: 'Italiano', short: 'IT' },
  { value: 'ru', label: 'Русский', short: 'RU' },
  { value: 'id', label: 'Bahasa Indonesia', short: 'ID' },
  { value: 'vi', label: 'Tiếng Việt', short: 'VI' },
]

/** The top strip: the mark, the name, and the way out to the source. */
export class AppBar extends AppElement {
  static properties = {
    stuck: { type: Boolean, reflect: true },
  }

  static styles = [
    reset,
    controls,
    css`
      :host {
        display: block;
        position: sticky;
        top: 0;
        z-index: 40;
      }

      .bar {
        display: flex;
        align-items: center;
        gap: 12px;
        height: calc(var(--bar-h) + env(safe-area-inset-top));
        padding: env(safe-area-inset-top) 16px 0;
        background: var(--surface);
      }

      :host([stuck]) .bar {
        box-shadow:
          0 1px 0 var(--line),
          var(--shadow-2);
      }

      .brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        text-decoration: none;
      }

      .brand__mark {
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
      }

      .brand__mark svg {
        width: 36px;
        height: 36px;
      }

      .brand__word {
        font-size: 14px;
        font-weight: 600;
        letter-spacing: -0.015em;
      }

      .bar__rule {
        width: 1px;
        height: 16px;
        background: var(--line);
      }

      .bar__note {
        font: 400 12px/1 var(--mono);
        color: var(--muted);
        letter-spacing: 0.01em;
      }

      .bar__end {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-left: auto;
      }

      .bar__credit {
        margin-right: 4px;
        font: 400 11px/1 var(--mono);
        color: var(--muted);
      }

      @media (max-width: 780px) {
        .bar {
          padding: 0 10px;
          gap: 8px;
        }

        .bar__note,
        .bar__credit,
        .bar__rule {
          display: none;
        }
      }
    `,
  ]

  stuck = false

  connectedCallback(): void {
    super.connectedCallback()
    window.addEventListener('scroll', this.syncScroll, { passive: true })
    this.syncScroll()
  }

  disconnectedCallback(): void {
    window.removeEventListener('scroll', this.syncScroll)
    super.disconnectedCallback()
  }

  render() {
    return html`
      <header class="bar">
        <a class="brand" href=${isExtension ? './index.html' : './'} aria-label="ImgCap">
          <span class="brand__mark">${brandMark()}</span>
          <span class="brand__word">ImgCap</span>
        </a>
        <span class="bar__rule" aria-hidden="true"></span>
        <span class="bar__note">${strings.note()}</span>

        <div class="bar__end">
          <span class="bar__credit">by molvqingtai</span>
          <a
            class="iconbtn"
            href="https://github.com/molvqingtai/imgcap"
            target="_blank"
            rel="noreferrer"
            aria-label=${strings.github()}
          >
            ${icon('github')}
          </a>
          <choice-picker
            layout="plain"
            .options=${LANGUAGES}
            .value=${getLocale()}
            aria-label=${strings.lang()}
            @pick=${this.onPickLanguage}
          ></choice-picker>
        </div>
      </header>
    `
  }

  private onPickLanguage = (event: AppEvent<'pick'>): void => {
    changeLocale(event.detail.value)
  }

  private syncScroll = (): void => {
    this.stuck = window.scrollY > 0
  }
}

customElements.define('app-bar', AppBar)
