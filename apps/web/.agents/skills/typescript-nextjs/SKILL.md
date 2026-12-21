---
name: typescript-nextjs
description: Conventions for this Next.js App Router + TypeScript web app (standalone output, server components first). Use when adding pages, layouts, route handlers, server actions, data fetching, metadata, env vars or styling. Triggers on "page", "route", "layout", "server action", "route handler", "fetch data", "next.config", "middleware", "NEXT_PUBLIC".
---

# Next.js (App Router)

Next.js changes between majors. Check the installed version in `package.json` and its docs (`node_modules/next/dist/docs/` when present) before using an API you remember.

## Layout

- `app/` — routes. `page.tsx` is a page, `layout.tsx` wraps children, `route.ts` is an HTTP handler. `app/healthz/route.ts` is the health check: keep it dependency-free.
- Non-route code goes outside `app/` (e.g. `lib/`, `components/`), imported as `@/lib/...`.

## Commands

```sh
npm ci
npm run dev         # local dev server
npm run typecheck   # next typegen && tsc --noEmit
npm run build       # production build (.next/standalone for the Docker image)
```

## Rules

- Server Components by default. Add `"use client"` only to the smallest component that needs state, effects or browser APIs.
- Fetch data on the server (in the component or a route handler). Never call your own route handlers from server components — call the function directly.
- Secrets are read only in server code (`process.env.X`). Anything `NEXT_PUBLIC_*` is shipped to the browser.
- Validate input in route handlers and server actions (shape, size, auth) before using it. Return generic errors.
- Security headers live in `next.config.ts`. Keep `poweredByHeader: false` and `output: "standalone"` (the Dockerfile depends on it).
- Images: `next/image`; fonts: `next/font`; links: `next/link`.
- On Vercel/Netlify the host builds the app; on a Cratbox server the Dockerfile does. Both run `npm run build`, so keep the build free of local-only assumptions.
