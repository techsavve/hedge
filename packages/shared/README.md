# @hedge/shared

Shared code for the hedge apps, compiled to `dist/` with `npm run build`.

Apps depend on it with `"@hedge/shared": "file:../../packages/shared"` and import from `@hedge/shared`.
Build it before the apps: `npm run setup` at the repository root does both, and so do CI and the Dockerfiles.
