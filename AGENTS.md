# hedge

A monorepo: one deployable per folder under `apps/`, shared code under `packages/`. `cratbox.json` lists them; `npm run setup` installs and builds everything in order, `make up` runs it all with docker-compose.

| Path | What | Runs on | Port |
| --- | --- | --- | --- |
| `apps/web` | Next.js web app | Vercel | 3000 |
| `apps/api` | Express 5 API (TypeScript), Postgres | Cratbox server | 8080 |
| `packages/shared` | API DTO types and pure logic (scoring, stats) | – | – |
| `packages/db` | Postgres pool, SQL migrations, repositories | – | – |
| `packages/infra` | ports and adapters for outside systems (mailer) | – | – |

Architecture: `../architecture.md`. New features follow its "How to add a feature" order: `packages/db` (repository + a **new** migration) → `packages/infra` (port + adapters + fake) → `apps/api/src/features/<area>/<feature>/` (`dto.ts` → `service.ts` → `controller.ts` → `index.ts`, mounted at the matching URL, plus a README) → `apps/web/src/datasource/<area>/slice/<feature>.slice.ts` → `apps/web/src/components/<area>/dashboard/widgets/<dashboard>/<feature>/`.

Each service folder has its own `AGENTS.md` with the commands and conventions for its stack — read it before changing code there. Keep changes to one app per commit when you can: `.github/workflows/ci.yml` tests and builds only the apps a change touches, and Cratbox redeploys only those apps (a change under `packages/` rebuilds the TypeScript apps).

## Skills

Task-specific guidance lives in `.agents/skills/<skill>/SKILL.md` (and in each service's own `.agents/skills`). Load the matching skill before you start:

- `.agents/skills/cratbox-deploy` — how this repository builds, deploys and is debugged on Cratbox.

## Rules

- Never commit secrets or `.env` files. Local values go in `.env` (git-ignored, see `.env.example`); production values go in the Cratbox console or the host's dashboard.
- Services listen on `$PORT` and answer `GET /healthz` fast, without touching a database. Handle SIGTERM: stop accepting work, finish in-flight requests, exit.
- Containers run as a non-root user; no secrets in `ENV`/`ARG`; keep `.dockerignore` current.
- Pin dependencies and commit lockfiles. Update them through the Dependabot PRs.
- Validate input at the edges, send security headers, log without secrets or personal data.
- Small focused commits; linear history (rebase, no merge commits). `main` deploys on push.

<!-- cratbox:start -->
## Shipping with Cratbox

A push to `main` deploys. `cratbox push -m "<message>"` scans for secrets, commits, rebases and pushes; `cratbox logs` shows the latest deployment's log and `cratbox fix` walks through a failure. Run `cratbox init` in this folder to link it and refresh this section with the project's details.
<!-- cratbox:end -->
