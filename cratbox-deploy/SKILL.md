---
name: cratbox-deploy
description: How this repository builds, deploys and is debugged on Cratbox. Use when deploying, when a deploy or CI run fails, when adding a service, environment variable, domain or database, or when touching Dockerfiles, workflows or health checks. Triggers on "deploy", "push", "build failed", "logs", "env var", "secret", "Dockerfile", "health check", "add a service", "rollback".
---

# Shipping on Cratbox

A push to the tracked branch deploys. Each service builds from its own folder (`root_dir`): the repository root for a monolith, `apps/<service>` in a monorepo. Services on a Cratbox server build their `Dockerfile`; services on Vercel, Netlify or Cloudflare Pages are built by that host (or by `.github/workflows/deploy-<service>.yml` when the host's GitHub app isn't installed).

## Commands

```sh
cratbox push -m "message"   # secret scan → commit → rebase → push (the push deploys)
cratbox deploy              # redeploy the current commit (pick services in a monorepo)
cratbox logs                # latest deployment's build and runtime log
cratbox fix                 # guided fix: local agent, cloud fix run, or rollback
cratbox context             # refresh .cratbox/context.md (apps, URLs, failures, findings)
```

Read `.cratbox/context.md` first when it exists: it lists live URLs, recent failures and open security findings. Fix critical/high findings before adding features.

## Contract every server service keeps

1. Listen on `$PORT` (0.0.0.0). Never hard-code the port.
2. `GET /healthz` returns 200 fast, without touching the database or other services. Readiness checks that need dependencies go on a separate route.
3. On SIGTERM: stop accepting connections, finish in-flight work within ~10 s, exit 0.
4. Run as a non-root user. No secrets in `ENV`/`ARG`; keep `.dockerignore` excluding `.git`, `.env*`, build output and dependencies.
5. Log JSON lines to stdout; never log secrets, tokens or personal data.

## Configuration and secrets

- Environment variables are set in the Cratbox console (server services) or the host's dashboard (external hosts). `.env.example` lists keys only; `.env` is git-ignored and local.
- Values prefixed `NEXT_PUBLIC_`, `VITE_` or `EXPO_PUBLIC_` are shipped to browsers/devices — never put secrets there.
- `cratbox push` refuses to push detected secrets. If one was committed anyway: rotate it first, then remove it from history.

## When a deploy fails

1. `cratbox logs` — find the first error, not the last line.
2. Build failures: reproduce locally with `docker build .` in the service folder (or the stack's build command), fix, push.
3. Crash on start: usually a missing env var, wrong `$PORT`, or a failing migration. Check the runtime log section.
4. Health check failing: `/healthz` must answer within a few seconds on `$PORT`.
5. Still stuck: `cratbox fix` — or roll back to the last good deployment from the same menu.

## Adding a service (monorepo)

Create `apps/<name>/` with a Dockerfile that follows the contract above, its own `AGENTS.md`, `CLAUDE.md` (`@AGENTS.md`) and `.env.example`, a path-filtered `.github/workflows/ci-<name>.yml`, and a Dependabot entry. `cratbox init` → "Add service" does all of it and links the service for CD.
