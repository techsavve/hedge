---
name: typescript-node
description: Conventions for this Node.js + TypeScript service (node:http, no framework, ESM, Node 24 type stripping). Use when adding routes, handlers, background jobs, tests or dependencies. Triggers on "add endpoint", "route", "handler", "middleware", "job", "worker", "node test", "tsconfig".
---

# Node.js + TypeScript service

## Layout

- `src/app.ts` — request handling (`handle`), helpers (`send`, `readJson`, `HttpError`, `log`). Add routes here.
- `src/server.ts` (API) or `src/worker.ts` (worker) — process entry: listen/loop, SIGTERM handling. Keep it thin.
- `test/*.test.ts` — `node:test` tests, run directly by Node (type stripping, no build).

## Commands

```sh
npm ci              # install exactly what package-lock.json says
npm run dev         # watch mode (runs the .ts sources directly)
npm run typecheck   # tsc --noEmit
npm test            # node --test
npm run build       # tsc → dist/
```

## Rules

- ESM only. Import local files with their `.ts` extension (`./app.ts`); `rewriteRelativeImportExtensions` turns them into `.js` on build.
- Only erasable TypeScript syntax (`erasableSyntaxOnly`): no `enum`, no `namespace`, no constructor parameter properties.
- Prefer the standard library (`node:http`, `fetch`, `node:test`, `node:crypto`). Add a dependency only when it removes real code, pin it exactly, commit the lockfile.
- Validate every request body at the edge: read it with `readJson` (size-capped), then check the shape before use; reply 400 with a short message, never echo internals.
- Errors: throw `HttpError(status, message)` for client errors; anything else is logged and becomes a 500 without details.
- Keep `/healthz` dependency-free. Put DB checks on a separate readiness route.
- Long work doesn't belong in a request: hand it to a worker/queue.
