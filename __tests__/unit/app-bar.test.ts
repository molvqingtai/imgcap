import { expect, it, vi } from 'vitest'
import { AppBar } from '../../web/src/ui/app-bar'

vi.mock('../../web/src/platform', () => ({ isExtension: true }))

it('links the logo to the extension entry file', async () => {
  const bar = document.body.appendChild(new AppBar())
  try {
    await bar.updateComplete
    const brand = bar.shadowRoot?.querySelector<HTMLAnchorElement>('a[aria-label="ImgCap"]')
    expect(brand?.getAttribute('href')).toBe('./index.html')
  } finally {
    bar.remove()
  }
})
