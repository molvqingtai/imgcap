import { css } from 'lit'

/* Shared across the components: the reset every shadow root needs, plus the
   couple of inline text affordances that show up in more than one of them.
   Colours and shapes arrive as custom properties from base.css, which mirrors
   the Material 3 roles produced by `m3e-theme`. */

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
