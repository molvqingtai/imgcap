import { svg, type SVGTemplateResult } from 'lit'

/* Icons: lucide (ISC), plus the GitHub mark. Each one is the <svg> itself so a
   component can drop it straight into its template. */

export type IconName =
  | 'image'
  | 'download'
  | 'close'
  | 'github'
  | 'plus'
  | 'refresh'
  | 'reset'
  | 'command'
  | 'check'
  | 'broom'

const CONTENT: Record<IconName, () => SVGTemplateResult> = {
  image: () =>
    svg`<rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />`,
  download: () =>
    svg`<path d="M12 15V3" />
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="m7 10 5 5 5-5" />`,
  close: () => svg`<path d="M18 6 6 18" /><path d="m6 6 12 12" />`,
  github: () =>
    svg`<path
          fill="currentColor"
          stroke="none"
          fill-rule="evenodd"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.4 7.4 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
        />`,
  plus: () => svg`<path d="M5 12h14" /><path d="M12 5v14" />`,
  refresh: () =>
    svg`<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
        <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
        <path d="M8 16H3v5" />`,
  reset: () =>
    svg`<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />`,
  command: () =>
    svg`<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />`,
  check: () => svg`<path d="M20 6 9 17l-5-5" />`,
  broom: () =>
    svg`<path d="M13.5 10.5 22 2" />
        <path
          d="M14.734 13.841a2 2 0 00-.314-2.42L12.58 9.58a2 2 0 00-2.421-.314l-7.657 4.461A1 1 0 002.3 15.3l6.403 6.403a1 1 0 001.571-.204z"
        />
        <path d="m5 18 2-2" />
        <path d="m7.699 10.7 5.602 5.601" />`,
}

const VIEWBOX: Partial<Record<IconName, string>> = { github: '0 0 16 16' }

export const icon = (name: IconName, className = ''): SVGTemplateResult =>
  svg`<svg class=${className} aria-hidden="true" viewBox=${VIEWBOX[name] ?? '0 0 24 24'}>${CONTENT[name]()}</svg>`

/** The same mark with a slot attribute, for the m3e buttons and chips. */
export const iconIn = (name: IconName, slot: string, className = ''): SVGTemplateResult =>
  svg`<svg slot=${slot} class=${className} aria-hidden="true" viewBox=${VIEWBOX[name] ?? '0 0 24 24'}>${CONTENT[name]()}</svg>`
