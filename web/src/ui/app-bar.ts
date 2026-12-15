import { LitElement, css, html } from 'lit'
import type { I18n } from '../core/i18n'
import type { Lang } from '../core/types'
import { brandMark } from './brand-mark'
import './choice-picker'
import type { PickerOption } from './choice-picker'
import { icon } from './icons'
import { controls, reset } from './styles'

const LANGUAGES: PickerOption[] = [
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'zh', label: '中文', short: 'ZH' },
  { value: 'ja', label: '日本語', short: 'JA' },
]

/** The top strip: the mark, the name, and the way out to the source. */
export class AppBar extends LitElement {
  static properties = {
    i18n: { attribute: false },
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

  i18n!: I18n
  stuck = false

  private off?: () => void

  connectedCallback(): void {
    super.connectedCallback()
    window.addEventListener('scroll', this.syncScroll, { passive: true })
    this.syncScroll()
    this.bind()
  }

  disconnectedCallback(): void {
    window.removeEventListener('scroll', this.syncScroll)
    this.off?.()
    this.off = undefined
    super.disconnectedCallback()
  }

  willUpdate(): void {
    this.bind()
  }

  render() {
    const t = (key: string, vars?: Record<string, unknown>) => this.i18n.t(key, vars)

    return html`
      <header class="bar">
        <a class="brand" href="./" aria-label="ImgCap">
          <span class="brand__mark">${brandMark()}</span>
          <span class="brand__word">ImgCap</span>
        </a>
        <span class="bar__rule" aria-hidden="true"></span>
        <span class="bar__note">${t('note')}</span>

        <div class="bar__end">
          <span class="bar__credit">by molvqingtai</span>
          <a
            class="iconbtn"
            href="https://github.com/molvqingtai/imgcap"
            target="_blank"
            rel="noreferrer"
            aria-label=${t('github')}
          >
            ${icon('github')}
          </a>
          <choice-picker
            layout="plain"
            .options=${LANGUAGES}
            .value=${this.i18n.lang}
            aria-label=${t('lang')}
            @pick=${this.onPickLanguage}
          ></choice-picker>
        </div>
      </header>
    `
  }

  private bind(): void {
    if (this.off || !this.i18n) return
    this.off = this.i18n.subscribe(() => this.requestUpdate())
  }

  private onPickLanguage = (event: CustomEvent<{ value: string }>): void => {
    this.i18n.setLang(event.detail.value as Lang)
  }

  private syncScroll = (): void => {
    this.stuck = window.scrollY > 0
  }
}

customElements.define('app-bar', AppBar)
