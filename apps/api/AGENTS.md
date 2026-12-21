# api

Node.js API (TypeScript) in the hedge monorepo, at `apps/api`. Runs on Cratbox server; a push to `main` that touches this folder deploys it.

Read `.agents/skills/typescript-node/SKILL.md` for the TypeScript/Node conventions. This service uses **Express 5** (not bare `node:http`): `src/app.ts` builds the app, features live in `src/features/<area>/<feature>/` (dto → service → controller → index router), config is validated with zod in `src/config.ts`, and every response uses the `{ data }` / `{ error: { code, message } }` envelope. Repository-wide rules are in the root `AGENTS.md`.

## Boundaries

- Work inside `apps/api/`. Shared code goes in `packages/`, not copied between services.
- Run commands from this folder. The Docker build context is the repository root (the image needs `packages/`); the Dockerfile copies only what it uses.
- Schema changes go in a new `packages/db/migrations/NNN_*.sql` file; never edit an applied migration.
- Listens on `$PORT` (default 8080). `GET /healthz` must stay fast and dependency-free.
- Configuration comes from environment variables; list new keys (no values) in `.env.example`.
