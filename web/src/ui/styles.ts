import { css } from 'lit'

/* Shared across the components: the reset every shadow root needs, and the
   Material 3 controls that show up in more than one of them. Tokens live in
   base.css and reach every shadow root through inheritance. */

export const reset = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  [hidden] {
    display: none !important;
  }

  button {
    font: inherit;
    color: inherit;
    -webkit-tap-highlight-color: transparent;
  }

  a {
    color: inherit;
  }

  :focus-visible {
    outline: 3px solid var(--primary);
    outline-offset: 2px;
  }

  svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
`

export const visuallyHidden = css`
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
`

export const controls = css`
  /* Material 3 buttons: filled (--ink), filled tonal (--lime), outlined (--soft) */
  .btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 40px;
    padding: 0 24px;
    border: 0;
    border-radius: var(--shape-full);
    background: transparent;
    color: var(--primary);
    font: var(--type-label-large);
    letter-spacing: 0.1px;
    white-space: nowrap;
    cursor: pointer;
    overflow: hidden;
    isolation: isolate;
    transition:
      background 0.18s var(--ease-standard),
      border-color 0.18s var(--ease-standard),
      box-shadow 0.18s var(--ease-standard);
  }

  .btn::before {
    content: '';
    position: absolute;
    inset: 0;
    background: currentColor;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.14s var(--ease-standard);
  }

  .btn:hover:not(:disabled)::before {
    opacity: 0.08;
  }

  .btn:focus-visible::before,
  .btn:active:not(:disabled)::before {
    opacity: 0.12;
  }

  .btn:disabled {
    cursor: not-allowed;
    background: color-mix(in srgb, var(--on-surface) 12%, transparent);
    color: color-mix(in srgb, var(--on-surface) 38%, transparent);
  }

  .btn .icon {
    width: 18px;
    height: 18px;
  }

  .btn--ink {
    background: var(--primary);
    color: var(--on-primary);
  }

  .btn--lime {
    background: var(--secondary-container);
    color: var(--on-secondary-container);
  }

  .btn--soft {
    border: 1px solid var(--outline);
    background: transparent;
    color: var(--primary);
  }

  .btn--soft:hover:not(:disabled) {
    border-color: var(--primary);
  }

  .btn--soft:disabled {
    border-color: transparent;
    background: transparent;
  }

  .btn--icon {
    width: 40px;
    padding: 0;
    border-radius: 50%;
  }

  .btn--icon .icon {
    width: 20px;
    height: 20px;
  }

  .btn--soft.btn--icon {
    border-color: transparent;
    color: var(--on-surface-variant);
  }

  /* Material 3 standard icon button */
  .iconbtn {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--on-surface-variant);
    cursor: pointer;
    overflow: hidden;
    isolation: isolate;
    transition: color 0.14s var(--ease-standard);
  }

  .iconbtn::before {
    content: '';
    position: absolute;
    inset: 0;
    background: currentColor;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.14s var(--ease-standard);
  }

  .iconbtn:hover:not(:disabled)::before {
    opacity: 0.08;
  }

  .iconbtn:focus-visible::before,
  .iconbtn:active:not(:disabled)::before {
    opacity: 0.12;
  }

  .iconbtn:disabled {
    color: color-mix(in srgb, var(--on-surface) 38%, transparent);
    cursor: not-allowed;
  }

  .iconbtn svg {
    width: 20px;
    height: 20px;
  }

  .iconbtn--sm {
    width: 36px;
    height: 36px;
  }

  .iconbtn--sm svg {
    width: 18px;
    height: 18px;
  }

  .linkbtn {
    padding: 0;
    border: 0;
    background: none;
    color: var(--primary);
    font: var(--type-label-large);
    text-decoration: none;
    cursor: pointer;
  }

  .linkbtn:hover {
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .sep {
    padding: 0 4px;
    color: var(--outline-variant);
  }
`
