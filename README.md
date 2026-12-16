# Daros 360 Tools

Daros 360 Tools is a Next.js, React, TypeScript and Tailwind CSS collection of browser-first online utilities.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Quality

```bash
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
```

## Architecture

- Approved branding assets live in `public/branding` and are rendered through the reusable `Logo` component
- Static tool and category metadata is maintained in `src/config`
- `toolRegistry` and `categoryRegistry` provide typed ID/slug lookups
- Search, category filters, sorting, favorites and recently used tools share the registry
- Favorites and recent history are stored as non-sensitive browser preferences
- Reusable shell components live in `src/components`
- Tool pages are generated from the central registry
- Image tools use local Canvas processing for JPEG, PNG and WebP files; inputs are capped at 25 MB and 50 megapixels
- Image outputs include downloadable previews; image-to-PDF uses PDF-lib entirely in the browser
- PDF tools use PDF-lib, PDF.js and JSZip locally for merging, page extraction/splitting, rotation, numbering, JPG conversion and structural optimization
- PDF uploads are signature-checked and limited to 50 MB; encrypted PDFs are rejected with an explanation, and PDF optimization does not recompress embedded images
- Text utilities update instantly in the browser, include configurable case, line and whitespace operations, and limit input to 100,000 characters
- Text results and live counters can be copied; Clear preserves tool options while Reset restores their defaults
- Developer utilities include JSON, HTML and XML validation/formatting, UTF-8 Base64 and URL conversion, UUID generation, timestamp and color conversion, and a safe Markdown preview with copyable results and sample inputs
- Calculator tools cover percentage operations, calendar age/date differences, length/mass/temperature conversion, adult BMI ranges, fixed-rate loan EMI, GST and discounts, with validated live results
- File processing uses browser APIs and browser-compatible libraries
- No database, separate backend or login is required

## Monetization readiness

- `AdSlot` is a responsive, labelled placement. It loads AdSense lazily only when a placement is mounted, publisher and slot IDs are configured, and the caller passes an explicit `consentGranted` signal.
- The public AdSense publisher ID is configured in `src/components/monetization/ad-slot.tsx`. Configure `NEXT_PUBLIC_ADSENSE_SLOT_ID` in the deployment environment for each approved placement. No advertising placement is enabled by default; a mounted placement also requires an explicit consent signal.
- `AffiliateLink` accepts an HTTPS URL, adds `sponsored`, `nofollow` and `noreferrer`, and displays an affiliate disclosure with the link.
- Keep ad placements in the normal page flow. These components do not create sticky ads, popups, or interstitials.

## Production deployment

See [Cloudflare Workers deployment](./docs/cloudflare-deployment.md) for the existing Next.js app setup, preview, deployment, and production checklist.
