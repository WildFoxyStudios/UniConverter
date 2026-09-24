# UniConverter

UniConverter is a local-first multimedia workstation built with Next.js. It groups video, audio, PDF, image conversion, and utility tools in one browser application.

## Privacy

The application is designed to process files in the browser. Media previews, conversions, and exports use browser APIs such as Canvas, Web Audio, WebCodecs where available, and object URLs. Files are not sent to an application backend by these tools. Browser capabilities, memory limits, and format support still vary by device.

## Tool suites

- Video: trim, merge, crop, subtitles, capture, GIF conversion, chroma key, and editing utilities.
- Audio: recording, cutting, joining, conversion, BPM, tuner, equalizer, and visualization tools.
- PDF: merge, split, organize, redact, protect, sign, and document conversion tools.
- Converters: image conversion, compression, cropping, EXIF removal, favicons, filters, and image utilities.
- Utilities: QR and barcode tools, hashes, encoders, diffing, palettes, passwords, and archive extraction.

## Requirements

- Node.js 20 or newer
- npm

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a modern browser. Camera, microphone, and screen recording tools require a secure context and explicit browser permission.

## Quality checks

```bash
npm run lint
npm test
npm run build
npm run verify
```

`verify` runs linting, the Vitest suite, and a production build in that order. Run it before deploying a local build.

## Browser tests

Install the local Chromium runtime once, then run browser regressions against a local Next server:

```bash
npx playwright install chromium
npm run test:e2e
```

The browser suite uses generated local files and does not request camera, microphone, or screen-sharing permissions.

## Security baseline

Every route sends defensive headers for MIME sniffing, referrer handling, framing, and browser permissions. The Content Security Policy permits same-origin assets plus `blob:` and `data:` sources required for local file previews and workers.

The current CSP allows inline scripts and styles for compatibility with the existing Next.js rendering and JSON-LD markup. A future nonce-based CSP should replace those allowances; that change requires dynamic rendering and must be tested against every file-processing route.

## Project structure

- `src/app`: App Router pages, layouts, metadata routes, and global states.
- `src/components`: shared layout, PWA, interaction, SEO, and editor components.
- `src/lib`: client-side media engines, tool registry, history, i18n, theme, and SEO helpers.
- `tests`: Vitest regression and integrity tests.
# UniConverter
