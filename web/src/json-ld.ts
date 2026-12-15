/**
 * The search engines' copy of the page's facts, as a JSON-LD block. Kept out
 * of index.html so the extension page, which refuses inline scripts, can
 * share the same document.
 */
const DATA = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'ImgCap',
  url: 'https://imgcap.vercel.app/',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any (browser)',
  description:
    'Compress JPG, PNG, WebP and AVIF images to a target file size entirely in the browser. Nothing is uploaded.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  license: 'https://opensource.org/licenses/MIT',
}

export function injectJsonLd(): void {
  const script = document.createElement('script')
  script.type = 'application/ld+json'
  script.textContent = JSON.stringify(DATA)
  document.head.append(script)
}
