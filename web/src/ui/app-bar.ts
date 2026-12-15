import { css, html } from 'lit'
import { changeLocale, getLocale } from '../i18n/locale'
import { strings } from '../i18n/strings'
import { brandMark } from './brand-mark'
import './choice-picker'
import type { PickerOption } from './choice-picker'
import { AppElement } from './element'
import type { AppEvent } from './events'
import { icon } from './icons'
import { controls, reset } from './styles'

const LANGUAGES: PickerOption[] = [
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'zh-CN', label: '中文', short: 'ZH' },
  { value: 'ja', label: '日本語', short: 'JA' },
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
        padding: env(safe-area-inset-top) 24px 0;
        background: color-mix(in srgb, var(--surface) 92%, transparent);
        backdrop-filter: blur(16px);
        transition:
          background 0.2s var(--ease-standard),
          box-shadow 0.2s var(--ease-standard);
      }

      :host([stuck]) .bar {
        background: var(--surface-container);
        box-shadow: var(--elev-1);
      }

      .brand {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        border-radius: var(--shape-md);
        text-decoration: none;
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
      }

      .brand__word {
        font: var(--type-title-large);
        letter-spacing: -0.2px;
        color: var(--on-surface);
      }

      .bar__note {
        margin-left: 2px;
        padding: 6px 12px;
        border-radius: var(--shape-full);
        background: var(--surface-container-low);
        color: var(--on-surface-variant);
        font: var(--type-label-medium);
        letter-spacing: 0.2px;
        white-space: nowrap;
      }

      .bar__end {
        display: flex;
        align-items: center;
        gap: 4px;
        margin-left: auto;
      }

      @media (max-width: 780px) {
        .bar {
          padding-left: 12px;
          padding-right: 8px;
          gap: 8px;
        }

        .bar__note {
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
        <a class="brand" href="./" aria-label="ImgCap">
          <span class="brand__mark">${brandMark()}</span>
          <span class="brand__word">ImgCap</span>
        </a>
        <span class="bar__note">${strings.note()}</span>

        <div class="bar__end">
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
