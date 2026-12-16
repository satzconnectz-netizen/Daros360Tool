# Cloudflare Workers deployment

This guide keeps the existing Next.js 16 application and uses the OpenNext
Cloudflare adapter. Cloudflare currently recommends `vinext` for new Workers
projects; it is a separate, beta migration path. Re-evaluate it after checking
this repository against the current compatibility dashboard rather than
replacing the production framework without testing.

The instructions below prepare a Worker deployment. They do not deploy the site
or require Cloudflare credentials in the repository.

## Requirements

- A Cloudflare account with Workers enabled and Wrangler authentication.
- A Node.js release supported by the installed Next.js and OpenNext versions.
- The current production build, tests, and lint checks passing.
- A custom domain attached to the Worker, or a `workers.dev` hostname.

## Configure OpenNext

Install the adapter and Wrangler as project dependencies, then commit the
resulting package manifest and lockfile:

```bash
npm install @opennextjs/cloudflare
npm install --save-dev wrangler
```

Add `open-next.config.ts` at the repository root:

```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
```

Add `wrangler.jsonc` at the repository root. Update the compatibility date when
deploying so it is current, and keep the Worker name unique within your
Cloudflare account:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "daros-360-tools",
  "main": ".open-next/worker.js",
  "upload_source_maps": true,
  "compatibility_date": "2026-12-09",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS",
  },
  "observability": {
    "enabled": true,
  },
}
```

The Worker uses the Node.js compatibility flag required by OpenNext. This
application does not currently need an R2 bucket, database, or runtime secret
for its browser-side tools. Configure an R2 incremental-cache binding only if
you later need persistent ISR or cache data across Worker instances.

Add these scripts to `package.json`:

```json
{
  "scripts": {
    "cf:preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview",
    "cf:deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy"
  }
}
```

`public/_headers` configures immutable caching only for content-hashed
`/_next/static/` assets. Do not apply that long-lived cache policy to HTML,
robots, the sitemap, or generated tool results.

## Preview and deploy

Authenticate Wrangler interactively on the deployment machine:

```bash
npx wrangler login
```

Build and run in the local Workers runtime before deploying:

```bash
npm run cf:preview
```

Check the preview for route rendering, metadata, tool workflows, file
downloads, and responsive layouts. Then deploy:

```bash
npm run cf:deploy
```

Alternatively, connect the repository to Cloudflare Workers Builds and use the
OpenNext build/deploy commands documented by Cloudflare for that build
configuration. Add public `NEXT_PUBLIC_*` values as build variables; they are
embedded at build time and must never contain secrets. No ad placement is
enabled by default. The AdSense publisher ID is configured in
`src/components/monetization/ad-slot.tsx` and can be overridden with
`NEXT_PUBLIC_ADSENSE_PUBLISHER_ID`. Set `NEXT_PUBLIC_ADSENSE_SLOT_ID` for each
approved placement and connect `consentGranted` to an appropriate consent flow
before mounting it.

## Production checklist

- Confirm the Worker domain, HTTPS redirect, DNS, and rollback/version strategy
  in Cloudflare.
- Verify `/`, `/tools`, category and individual-tool routes, `/robots.txt`, and
  `/sitemap.xml` on the deployed hostname.
- Check response security headers and the `/_next/static/` cache policy at the
  edge. Enable HSTS only after HTTPS is confirmed for every production
  hostname.
- Review a Content Security Policy before enabling third-party scripts. This
  app does not set a restrictive CSP yet; account for Next.js runtime scripts
  and any consent-gated advertising rather than adding a broad allowlist.
- Confirm file inputs are processed locally and do not appear in Worker
  request bodies or logs.
- Run the tool workflows and mobile viewport checks against the Worker
  preview, not just `next dev`.
- Review Cloudflare Worker compressed bundle-size output and limits for the
  account plan. Keep PDF/image libraries isolated to their tool routes.
- Keep Cloudflare credentials, private API keys, and `.dev.vars` out of Git.

The repository is built with `next build` for local CI checks. A successful
Next.js build alone does not verify the OpenNext adapter or a live Cloudflare
deployment; always run the Worker preview and deploy from an authenticated
Cloudflare environment.

## References

- [Cloudflare: Next.js on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)
- [Cloudflare: OpenNext adapter](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)
- [OpenNext Cloudflare: get started](https://opennext.js.org/cloudflare/get-started)
- [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
