import '@m3e/web/app-bar'
import '@m3e/web/button'
import '@m3e/web/icon-button'
import '@m3e/web/menu'
import { css, html } from 'lit'
import { changeLocale, getLocale } from '../i18n/locale'
import { strings } from '../i18n/strings'
import { brandMark } from './brand-mark'
import { AppElement } from './element'
import { emit } from './events'
import { icon, iconIn } from './icons'
import { reset } from './styles'

const LANGUAGES = [
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'zh-CN', label: '中文', short: 'ZH' },
  { value: 'ja', label: '日本語', short: 'JA' },
]

/** The top app bar: the mark, the name, and the way out to the source. */
export class AppBar extends AppElement {
  static properties = {
    stuck: { type: Boolean, reflect: true },
  }

  static styles = [
    reset,
    css`
      :host {
        display: block;
        position: sticky;
        top: 0;
        z-index: 40;
        background: var(--surface);
        transition: background 0.18s var(--ease-standard);
      }

      :host([stuck]) {
        background: var(--surface-container);
        box-shadow: var(--elev-1);
      }

      m3e-app-bar {
        --m3e-app-bar-container-color: transparent;
        --m3e-app-bar-small-container-height: var(--bar-h);
        --m3e-app-bar-padding-left: 16px;
        --m3e-app-bar-padding-right: 12px;
      }

      .brand {
        display: inline-grid;
        place-items: center;
        width: 40px;
        height: 40px;
        text-decoration: none;
        border-radius: var(--shape-full);
      }

      .brand__mark {
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
      }

      .brand__mark svg {
        width: 40px;
        height: 40px;
        stroke: none;
      }

      .brand__word {
        color: var(--on-surface);
        font: var(--type-title-large);
        letter-spacing: -0.3px;
      }

      .bar__note {
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
      }

      .bar__end {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .bar__credit {
        margin-right: 6px;
        color: var(--on-surface-variant);
        font: 400 11px/1 var(--mono);
      }

      .lang-btn {
        --m3e-text-button-label-text-color: var(--on-surface-variant);
        --m3e-text-button-label-text-font-size: 12px;
        --m3e-text-button-label-text-tracking: 0.06em;
        min-width: 48px;
      }

      .add--wide {
        --m3e-button-leading-space: 16px;
        --m3e-button-trailing-space: 20px;
      }

      .add--compact {
        display: none;
      }

      m3e-menu {
        --m3e-menu-container-min-width: 176px;
      }

      @media (max-width: 780px) {
        :host {
          --m3e-app-bar-padding-left: 8px;
        }

        m3e-app-bar {
          --m3e-app-bar-padding-left: 8px;
          --m3e-app-bar-padding-right: 6px;
        }

        .bar__note,
        .bar__credit {
          display: none;
        }
      }

      @media (max-width: 640px) {
        .add--wide {
          display: none;
        }

        .add--compact {
          display: inline-flex;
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
    const locale = getLocale()
    const current = LANGUAGES.find((language) => language.value === locale) ?? LANGUAGES[0]

    return html`
      <m3e-app-bar>
        <a class="brand" slot="leading" href="./" aria-label="ImgCap">
          <span class="brand__mark">${brandMark()}</span>
        </a>
        <span slot="title" class="brand__word">ImgCap</span>
        <span slot="subtitle" class="bar__note">${strings.note()}</span>
        <div slot="trailing" class="bar__end">
          <span class="bar__credit">by molvqingtai</span>
          <m3e-icon-button
            href="https://github.com/molvqingtai/imgcap"
            target="_blank"
            rel="noreferrer"
            aria-label=${strings.github()}
          >
            ${icon('github')}
          </m3e-icon-button>
          <m3e-button class="lang-btn" variant="text" size="small">
            <m3e-menu-trigger for="lang-menu">${current.short}</m3e-menu-trigger>
          </m3e-button>
          <m3e-button class="add--wide" variant="tonal" @click=${this.requestFiles}>
            ${iconIn('plus', 'icon')}
            <span>${strings.add()}</span>
          </m3e-button>
          <m3e-icon-button
            class="add--compact"
            variant="tonal"
            aria-label=${strings.add()}
            title=${strings.add()}
            @click=${this.requestFiles}
          >
            ${icon('plus')}
          </m3e-icon-button>
        </div>
      </m3e-app-bar>

      <m3e-menu id="lang-menu" position-x="after" position-y="below">
        ${LANGUAGES.map(
          (language) => html`
            <m3e-menu-item @click=${() => this.chooseLanguage(language.value)}>
              ${language.value === locale ? iconIn('check', 'icon') : ''} ${language.label}
            </m3e-menu-item>
          `,
        )}
      </m3e-menu>
    `
  }

  private chooseLanguage(locale: string): void {
    changeLocale(locale)
  }

  private requestFiles = (): void => {
    emit(this, 'add-request', undefined)
  }

  private syncScroll = (): void => {
    this.stuck = window.scrollY > 0
  }
}

customElements.define('app-bar', AppBar)
