# syntax=docker/dockerfile:1
# Built from the repository root: docker build -f apps/web/Dockerfile .
# The image mirrors the repo layout (/repo/packages, /repo/apps/web) so the
# file:../../packages/* dependencies and Next's monorepo tracing root line up.
FROM node:24-alpine AS cratbox-packages
COPY packages/ /repo/packages/
RUN for d in /repo/packages/*/; do (cd "$d" && npm ci --no-audit --no-fund && npm run build && npm prune --omit=dev) || exit 1; done

FROM node:24-alpine AS deps
WORKDIR /repo/apps/web
COPY --from=cratbox-packages /repo/packages /repo/packages
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci

FROM node:24-alpine AS build
WORKDIR /repo/apps/web
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=cratbox-packages /repo/packages /repo/packages
COPY --from=deps /repo/apps/web/node_modules ./node_modules
COPY apps/web/ .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
# API_URL (where this server reaches the Express API) is read at runtime.
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S -g 10001 app && adduser -S -u 10001 -G app app
# Standalone output is laid out relative to the monorepo root.
COPY --from=build --chown=app:app /repo/apps/web/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=app:app /repo/apps/web/public ./apps/web/public
USER app
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
