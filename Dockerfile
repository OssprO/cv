# syntax=docker/dockerfile:1
# Production images (docs/adr/0003-despliegue-en-el-vps.md), built from the repository root:
#   docker build --target api -t cv-api .
#   docker build --target web -t cv-web .

# ---- The workspace, installed and compiled ----
FROM node:24-bookworm-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true HUSKY=0
RUN corepack enable
WORKDIR /repo
# Dependencies first: a change in the code reuses this layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch --frozen-lockfile
COPY . .
# Only what the two images need: not the e2e suite's browsers and containers.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile --offline --filter @cv/backend... --filter @cv/frontend...
RUN pnpm --filter @cv/backend --filter @cv/frontend build
# Strapi's production dependencies alone.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm --filter @cv/backend deploy --prod --legacy /out/api

# ---- API: Strapi, compiled, with its admin panel; migrates the database as it starts ----
FROM node:24-bookworm-slim AS api
LABEL org.opencontainers.image.source="https://github.com/OssprO/cv"
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/api/node_modules ./node_modules
COPY --from=build /out/api/package.json ./
# The compiled app (config/, src/, the admin's build/) at the root, as a JavaScript app: with
# no tsconfig.json, Strapi's commands (admin:reset-user-password among them) run as they are
# instead of compiling sources the image doesn't have.
COPY --from=build /repo/backend/dist/config ./config
COPY --from=build /repo/backend/dist/src ./src
COPY --from=build /repo/backend/dist/build ./build
COPY --from=build /repo/backend/favicon.png ./
COPY --from=build /repo/backend/public ./public
COPY --from=build /repo/backend/database ./database
# Files uploaded in the admin: a volume mounted here. Docker gives a new volume this folder's
# owner, so Strapi (node) can write in it.
RUN mkdir -p public/uploads && chown node:node public/uploads
USER node
EXPOSE 1337
# The first start on a restored database migrates it: give it time before counting failures.
HEALTHCHECK --interval=15s --timeout=3s --start-period=120s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:1337/_health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "node_modules/@strapi/strapi/bin/strapi.js", "start"]

# ---- Web: the built page behind nginx, which also passes /api to Strapi ----
FROM nginxinc/nginx-unprivileged:1.31-alpine AS web
LABEL org.opencontainers.image.source="https://github.com/OssprO/cv"
COPY infra/web/default.conf /etc/nginx/conf.d/default.conf
COPY infra/web/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /repo/frontend/dist/cv-osspro/browser /usr/share/nginx/html
HEALTHCHECK --interval=15s --timeout=3s --retries=3 \
  CMD ["wget", "-q", "--spider", "http://127.0.0.1:8080/"]
