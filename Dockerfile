FROM node:22.20.0-bookworm-slim AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN apt-get update \
  && apt-get install --no-install-recommends --yes openssl \
  && rm -rf /var/lib/apt/lists/* \
  && npm install --global pnpm@12.15.0 \
  && pnpm --version

WORKDIR /workspace

FROM base AS dependencies

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/api-contract/package.json packages/api-contract/package.json
COPY packages/eslint-config/package.json packages/eslint-config/package.json
COPY packages/prettier-config/package.json packages/prettier-config/package.json
COPY packages/typescript-config/package.json packages/typescript-config/package.json
COPY packages/vitest-config/package.json packages/vitest-config/package.json

RUN pnpm install --frozen-lockfile

FROM dependencies AS development

ENV NODE_ENV=development
ENV DATABASE_URL=postgresql://postgres:postgres@postgres:5432/ecopark_hub_dev?schema=public

COPY . .

CMD ["pnpm", "turbo", "run", "dev", "--filter=@ecopark-hub/api"]

FROM dependencies AS build

ENV DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ecopark_hub?schema=public

COPY . .

RUN pnpm turbo run build --filter=@ecopark-hub/api

FROM build AS production-dependencies

RUN pnpm deploy --filter=@ecopark-hub/api --prod /prod/api

FROM node:22.20.0-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

RUN apt-get update \
  && apt-get install --no-install-recommends --yes openssl \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system --gid 1001 nodeapp \
  && useradd --system --uid 1001 --gid nodeapp --create-home nodeapp

COPY --from=production-dependencies --chown=nodeapp:nodeapp /prod/api/node_modules ./node_modules
COPY --from=production-dependencies --chown=nodeapp:nodeapp /prod/api/package.json ./package.json
COPY --from=build --chown=nodeapp:nodeapp /workspace/apps/api/dist ./dist

USER nodeapp

EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/main.js"]
