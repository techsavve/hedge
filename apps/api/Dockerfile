# syntax=docker/dockerfile:1
# Built from the repository root: docker build -f apps/api/Dockerfile .
# One image, two commands: the API (default) and the migrator, which runs first:
#   docker run … node dist/src/scripts/migrate.js
FROM node:26-alpine AS cratbox-packages
COPY packages/ /packages/
RUN for d in /packages/*/; do (cd "$d" && npm ci --no-audit --no-fund && npm run build && npm prune --omit=dev) || exit 1; done

FROM node:26-alpine AS build
WORKDIR /apps/api
COPY --from=cratbox-packages /packages /packages
COPY apps/api/package.json apps/api/package-lock.json ./
RUN npm ci
COPY apps/api/ .
RUN npm run build && npm prune --omit=dev

FROM node:26-alpine
ENV NODE_ENV=production PORT=8080
WORKDIR /apps/api
# packages/db ships its SQL migrations next to its dist/.
COPY --from=cratbox-packages /packages /packages
COPY --from=build --chown=node:node /apps/api/node_modules ./node_modules
COPY --from=build --chown=node:node /apps/api/dist ./dist
COPY --chown=node:node apps/api/package.json ./
USER node
EXPOSE 8080
CMD ["node", "dist/src/server.js"]
