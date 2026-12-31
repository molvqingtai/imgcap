> [!WARNING]
> **ImgCap is deprecated.** Development of the core library has moved to [ImgCat](https://github.com/molvqingtai/imgcat).
> Use [`@imgcat/canvas`](https://github.com/molvqingtai/imgcat/tree/master/canvas) for the original Canvas implementation or [`@imgcat/wasm`](https://github.com/molvqingtai/imgcat/tree/master/wasm) for jSquash and AVIF encoding.
> See the [migration guide](https://github.com/molvqingtai/imgcat#migrating-from-imgcap) for the import change. The web app and Chrome extension remain here for reference.

<img src="web/src/assets/logo-lockup.svg" width="240" height="63" alt="ImgCap">

Automatically compress images to approximate target file size using binary search algorithm.

[![version](https://img.shields.io/github/v/release/molvqingtai/imgcap)](https://www.npmjs.com/package/imgcap) [![workflow](https://github.com/molvqingtai/imgcap/actions/workflows/ci.yml/badge.svg)](https://github.com/molvqingtai/imgcap/actions) [![download](https://img.shields.io/npm/dt/imgcap)](https://www.npmjs.com/package/imgcap) [![npm package minimized gzipped size](https://img.shields.io/bundlejs/size/imgcap)](https://www.npmjs.com/package/imgcap)

```shell
$ pnpm install imgcap
```

**[Live demo](https://imgcap.vercel.app/)** · **[Chrome Web Store](https://chromewebstore.google.com/detail/imgcap/hojelhcohenedgbgakiphklfkfcijjjf)**

### Why?

Modern applications should handle image size constraints transparently, creating seamless user interactions. ImgCap implements intelligent auto-compression that respects file size limits while maintaining optimal image quality - enabling fluid, friction-free upload experiences that follow good human-computer interaction principles.

**Note**: The `targetSize` represents an ideal target. The actual output size will approximate this value within a reasonable tolerance range for optimal performance.

```typescript
// Before: User sees error, leaves frustrated
❌ "File too large: Image upload size cannot exceed 2MB"

// After: Seamless auto-compression
✅ await imgcap(userPhoto, { targetSize: 2 * 1024 * 1024 })
```

### Usage

```typescript
import imgcap from 'imgcap'

// Social media avatar (500KB limit)
const avatar = await imgcap(file, { targetSize: 500 * 1024 })

// With format conversion
const webp = await imgcap(imageFile, {
  targetSize: 300 * 1024,
  outputType: 'image/webp'
})
```

### API

```typescript
interface Options {
  targetSize: number // Target file size in bytes (approximate)
  outputType?: ImageType // Output format (default: same as input)
}

type ImageType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif'
```

#### Tolerance Behavior

The algorithm automatically applies smart tolerance based on target size:

- **Small files** (<100KB): ±1KB tolerance for high precision
- **Medium files** (100KB-100MB): ±1% tolerance for reasonable flexibility
- **Large files** (>100MB): ±1MB tolerance to avoid excessive processing

**Examples:**

- Target 50KB → Actual: 49-51KB
- Target 500KB → Actual: 495-505KB
- Target 50MB → Actual: 49.5-50.5MB
- Target 1GB → Actual: 1023-1025MB

**Browser only** - Requires OffscreenCanvas support (modern browsers).

### License

MIT © [molvqingtai](https://github.com/molvqingtai)
