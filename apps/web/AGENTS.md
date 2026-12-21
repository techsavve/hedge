# web

Next.js web app in the hedge monorepo, at `apps/web`. Runs on Vercel; a push to `main` that touches this folder deploys it.

Read `.agents/skills/typescript-nextjs/SKILL.md` before writing code here; it holds the stack's conventions and commands. Repository-wide rules are in the root `AGENTS.md`.

## Boundaries

- Work inside `apps/web/`. Shared code goes in `packages/`, not copied between services.
- Run commands from this folder. The Docker build context is the repository root (the image needs `packages/`).
- Styling: the Meridian Blue light theme lives in `src/app/globals.css` as shadcn-style tokens (`bg-card`, `text-muted-foreground`, `bg-primary`, `chart-1`…). Use the tokens and the primitives in `src/components/ui/`; never hard-code hex values in components.
- Listens on `$PORT` (default 3000). `GET /healthz` must stay fast and dependency-free.
- Configuration comes from environment variables; list new keys (no values) in `.env.example`.
