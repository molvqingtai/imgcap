import { css } from 'lit'

/* Shared across the components: the reset every shadow root needs, and the
   controls that show up in more than one of them. Tokens live in base.css and
   reach every shadow root through inheritance. */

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
    outline: 2px solid var(--ink);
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
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 12px;
    border: 1px solid var(--line-2);
    border-radius: var(--r-sm);
    background: var(--surface);
    color: var(--ink);
    font-size: 13px;
    font-weight: 500;
    letter-spacing: -0.005em;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background 0.14s ease,
      border-color 0.14s ease,
      transform 0.14s ease;
  }

  .btn:hover:not(:disabled) {
    background: var(--surface-3);
  }

  .btn:active:not(:disabled) {
    transform: translateY(1px);
  }

  .btn:disabled {
    cursor: not-allowed;
    border-color: var(--line);
    background: var(--surface-3);
    color: var(--muted);
    opacity: 1;
  }

  .btn .icon {
    width: 15px;
    height: 15px;
  }

  .btn--ink {
    border-color: var(--ink);
    background: var(--ink);
    color: #fff;
  }

  .btn--ink:hover:not(:disabled) {
    background: #232925;
    border-color: #232925;
  }

  .btn--lime {
    border-color: var(--lime-2);
    background: var(--lime);
    color: var(--lime-ink);
  }

  .btn--lime:hover:not(:disabled) {
    background: var(--lime-2);
  }

  .btn--soft {
    border-color: var(--line-2);
    background: var(--surface);
    color: var(--ink-2);
  }

  .btn--soft:hover:not(:disabled) {
    background: var(--surface-3);
    color: var(--ink);
  }

  .btn--icon {
    width: 32px;
    padding: 0;
    justify-content: center;
    color: var(--ink-2);
  }

  .btn--icon .icon {
    width: 20px;
    height: 20px;
  }

  .iconbtn {
    display: inline-grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: var(--r-sm);
    background: transparent;
    color: var(--ink-2);
    cursor: pointer;
    transition:
      background 0.14s ease,
      color 0.14s ease;
  }

  .iconbtn svg {
    width: 17px;
    height: 17px;
  }

  .iconbtn:hover:not(:disabled) {
    background: var(--surface-3);
    color: var(--ink);
  }

  .iconbtn--sm {
    width: 26px;
    height: 26px;
  }

  .iconbtn--sm svg {
    width: 15px;
    height: 15px;
  }

  .linkbtn {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    text-decoration: underline;
    text-decoration-color: var(--line-2);
    text-underline-offset: 2px;
    cursor: pointer;
  }

  .linkbtn:hover {
    text-decoration-color: currentColor;
  }

  .sep {
    padding: 0 6px;
    color: var(--line-2);
  }
`
