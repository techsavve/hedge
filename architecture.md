- **Sweeps** (for example "re-check every domain that is due") run on an interval under a Redis leader lock (`SET key NX PX`), enqueue de-duplicated jobs, and back off per item (`next_check_at`, `check_attempts`).
- **Long runs stream progress** to a Redis Stream `run:<id>` as typed frames: `{type:'event', seq, ...}`, `{type:'log', id, message, level}`, and exactly one terminal frame `{type:'complete'|'error'}` at the end. A crash before the run starts still writes the terminal frame. When the run ends, the frames are archived to `logs/<id>.jsonl` in S3. Data about third parties is streamed but never archived.
- **Locks** on long jobs have a TTL and are renewed while work runs, and released in `finally`.
- **Logging**: structured (pino), always with entity ids (`project_id`, `job_id`, `run_id`), never secrets, tokens, IPs of customer servers or personal data.

## 6. `apps/web`: Next.js frontend

```
apps/web/src/
  app/
    (public)/                   login, invite, marketing
    (protected)/                layout checks the session; pages are thin and render a feature component
    layout.tsx  providers.tsx  global-error.tsx  not-found.tsx
  datasource/                   all data access and client state; components never call fetch directly
    _base/
      api/                      axios/fetch instance (base URL, auth, request id), handleRequest/handleError, envelope unwrapping
      stream/                   SSE/WebSocket tail of a run stream, de-duplicated by cursor, auto-reconnect
      socket/  upload/
    <area>/                     project, dev, sale, content, agent, ...
      <area>.type.ts            shared types for the area
      slice/<feature>.slice.ts  Zustand slice: state + actions; each action calls the API and updates the store
      <area>.slice.ts           composes the slices into one store for the area
      index.ts                  public exports
      use-<thing>.tsx           hooks components use (selectors + actions)
  components/
    ui/                         design-system primitives (buttons, inputs, dialogs, tables)
    <area>/
      dashboard/
        widgets/
          _shared/              shared widget parts (status badges, records table, polling hook)
          <dashboard>/          dev, sale, content
            <feature>/
              index.tsx         entry for the feature
              widget/<list>/    list view: dashboard grid, cards, create modal
              widget/<item>[id]/ detail view: header, tabs/<tab>/index.tsx
              node/             the feature's node on a flow/canvas view, if there is one
  hooks/  lib/  utils/
```

Rules:
- **Pages are thin**: route params in, a feature component out. Business logic lives in datasource actions and pure helpers.
- **One store per area, built from slices.** Actions are async, show a toast on failure, and keep the store as the single source of truth for the UI.
- **Types mirror the API DTOs** (import from `packages/shared` where possible).
- **Status polling is cheap**: a dedicated `GET .../status` endpoint returns only the fields that change. A polling hook polls fast while something is in progress, slowly while it waits on the outside world, not at all when settled, and pauses when the tab is hidden. It reloads the full item only when the status changes.
- **Live runs** use the stream tail from `_base/stream`. The reducer that applies frames is pure, so a saved session can be rebuilt by replaying its frames.
- **Every view has empty, loading and error states.** Destructive or paid actions have an explicit confirm step that shows what will happen and the price.
- Use the Next.js version's own docs for routing, caching and server/client components; mark interactive components `'use client'`.

## 7. Cross-cutting rules

- **Configuration** comes only from env vars, validated at startup with zod. Ship a `.env.example`. Never commit secrets.
- **Security**: validate input at the edges, send security headers (helmet), rate-limit auth and webhooks, verify webhook signatures, encrypt stored third-party credentials, and never return provider internals to clients.
- **Tests**: unit-test pure logic (state machines, parsers, compaction, pricing) without I/O, test services with fake adapters and an in-memory or test database, and keep a few API tests per feature.
- **Docs**: each feature folder (backend and worker) has a short README with its flow diagram, endpoints, config and known limits.
- **Deploy**: one Docker image for api and worker (non-root user, multi-stage build, pinned versions), plus a migrator step that runs before them. Behind a reverse proxy with automatic TLS. Postgres and Redis with backups.

## 8. How to add a feature (follow this every time)

1. `packages/db`: model type + enums + pure logic + repository + a **new** migration.
2. `packages/infra`: a port and adapters (plus `fake.ts`) if the feature talks to an outside system.
3. `apps/api/src/features/.../<feature>/`: `dto.ts` → `service.ts` → `controller.ts` → `index.ts` router, mounted at the URL that matches the folder. Return 202 and enqueue for anything slow.
4. `apps/worker/src/features/queue/workers/<feature>/`: job handlers, plus a sweep if it needs re-checking.
5. `apps/web/src/datasource/<area>/slice/<feature>.slice.ts` and types, then `components/<area>/dashboard/widgets/<dashboard>/<feature>/` with list, detail/tabs and states.
6. Unit tests for the pure logic, a README for the feature, and typecheck plus lint clean.

Start by scaffolding this structure with one example feature implemented end to end through every layer, then build the rest of the application on it.