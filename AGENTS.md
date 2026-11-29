<!-- cratbox:start -->
## Shipping with Cratbox

This repository deploys to Cratbox project **who are we** — app **hedge**. A push to the tracked branch on GitHub deploys it.

**Project state:** `.cratbox/context.md` (apps, live URLs, recent deployments and failures, open security findings). Refresh it with `cratbox context`.

### Workflow
- Deploy: `cratbox push -m "<message>"` — scans for secrets, commits, rebases on the remote, pushes; the push deploys.
- Why did it fail: `cratbox logs` (latest deployment's log). Guided fix: `cratbox fix`.
- Redeploy without changes: `cratbox deploy`.
- Small focused commits with clear messages; linear history (rebase, no merge commits).

### Production rules
- Never commit secrets or `.env` files; set environment variables in the Cratbox console. `cratbox push` refuses to push detected secrets.
- Containers run as a non-root user; no secrets in `ENV`/`ARG`; keep `.dockerignore` current.
- Listen on `$PORT`; keep `GET /healthz` fast and dependency-free; handle SIGTERM gracefully.
- Pin dependency versions and commit lockfiles; fix critical/high findings listed in `.cratbox/context.md` before adding features.
- Validate input at the edges, send security headers, log without secrets or personal data.
- `.cratbox/` is local state — don't commit it.

The `cratbox` MCP server exposes the project's Cratbox cloud agents (start, follow and answer runs; list and fix security findings).

<!-- cratbox:end -->
