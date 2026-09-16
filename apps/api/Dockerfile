# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat python3 make g++
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

FROM base AS deps
# prisma.config.ts requires DATABASE_URL even for `prisma generate` during postinstall
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public"
ENV HUSKY=0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY prisma.config.ts ./
COPY libs/backend/database/prisma ./libs/backend/database/prisma
# Cache pnpm store across builds (requires DOCKER_BUILDKIT=1)
RUN --mount=type=cache,id=workspace-engine-pnpm,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store \
    && pnpm install --frozen-lockfile

FROM base AS builder
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public"
ENV HUSKY=0
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm exec nx build api --configuration=production

# Build with --platform=linux/amd64 to match ECS X86_64
FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat wget openssl \
  && wget -q -O /etc/ssl/certs/rds-global-bundle.pem \
    https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
ENV NODE_ENV=production
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public"
ENV NODE_EXTRA_CA_CERTS=/etc/ssl/certs/rds-global-bundle.pem
ENV RDS_CA_BUNDLE_PATH=/etc/ssl/certs/rds-global-bundle.pem

COPY --from=builder /app/dist/apps/api/package.json ./package.json
COPY --from=builder /app/dist/apps/api/main.js ./main.js
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/libs/backend/database/prisma ./libs/backend/database/prisma
# Platform bootstrap seed (admin users, model registry, addons, …)
COPY --from=builder /app/libs/backend/database/prisma/seed/bootstrap-prod.mjs ./libs/backend/database/prisma/seed/bootstrap-prod.mjs
COPY --from=builder /app/libs/backend/database/prisma/seed/data ./libs/backend/database/prisma/seed/data

RUN npm install --omit=dev --no-audit --no-fund \
  && npm install prisma@7.8.0 @prisma/adapter-pg@7.8.0 pg bcrypt --no-save --no-audit --no-fund \
  && npx prisma generate \
  && npm cache clean --force \
  && rm -rf /tmp/* /root/.npm \
  && find node_modules -type f \( -name "*.md" -o -name "*.map" -o -name "*.ts" -o -name "*.cts" -o -name "*.mts" \) -delete \
  && find node_modules -type d \( -name "test" -o -name "tests" -o -name "docs" \) -prune -exec rm -rf {} + 2>/dev/null || true

COPY docker/api-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "main.js"]
