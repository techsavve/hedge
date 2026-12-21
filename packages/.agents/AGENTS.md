# packages

Code shared by the apps of hedge. One folder per package; each is a small TypeScript library compiled to `dist/`, with its own `package.json` and lockfile.

## Conventions

- A package exports from `src/index.ts` and has no side effects on import.
- No secrets, no environment reads at import time, no network calls at module scope.
- Keep the public surface small and typed; breaking changes update every consumer in the same commit.
- TypeScript apps depend on a package with `"@hedge/<name>": "file:../../packages/<name>"`. Build packages before apps: `npm run setup` at the root, CI and the Dockerfiles all do.
- Apps that use packages build their image from the repository root (`docker build -f apps/<app>/Dockerfile .`); `apps/<app>/Dockerfile.dockerignore` keeps the context to `packages/` and that app.

## Packages

- `packages/shared`
