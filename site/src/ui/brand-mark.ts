import { svg, type SVGTemplateResult } from 'lit'

/* The app mark: a picture squeezed from both sides, in the lime of the brand.
   Kept as paths so it rides along with the component instead of a request. */
export const brandMark = (): SVGTemplateResult =>
  svg`<svg viewBox="0 0 418 242" aria-hidden="true"><g transform="translate(-0.75 -1.00)" fill="#c8f45a"><path fill-rule="evenodd" d="
M210 22
C168 22 136 5 110 5
C84 5 69 23 74 48
C78 69 92 93 92 122
C92 151 78 175 74 196
C69 221 84 239 110 239
C136 239 168 222 210 222
C252 222 284 239 310 239
C336 239 351 221 346 196
C342 175 328 151 328 122
C328 93 342 69 346 48
C351 23 336 5 310 5
C284 5 252 22 210 22Z
M290 70a23 23 0 1 1-46 0a23 23 0 1 1 46 0Z
M124 185Q111 185 119 174L171 106
Q179 95 188 105L216 137Q220 142 224 137L235 125
Q243 116 251 125L302 173Q313 185 298 185Z"/>
<g id="squeeze">
<path d="M56 116L17 105C6 102 2 92 7 83C12 74 23 72 32 79L64 104C71 110 66 119 56 116Z"/>
<path d="M56 128L17 139C6 142 2 152 7 161C12 170 23 172 32 165L64 140C71 134 66 125 56 128Z"/>
</g>
<use href="#squeeze" transform="translate(420 0) scale(-1 1)"/></g></svg>`
