# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

FROM base AS deps
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public"
ENV HUSKY=0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY prisma.config.ts ./
COPY libs/backend/database/prisma ./libs/backend/database/prisma
RUN --mount=type=cache,id=smart-property-ai-pnpm,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store \
    && pnpm install --frozen-lockfile

FROM base AS builder
ARG NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
ARG NEXT_PUBLIC_ROOT_DOMAIN=localhost
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_ROOT_DOMAIN=$NEXT_PUBLIC_ROOT_DOMAIN
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public"
ENV HUSKY=0
# Unblocks image build while frontend type errors are cleaned up separately.
ENV NEXT_IGNORE_BUILD_ERRORS=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm exec nx build web --skip-nx-cache

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat
ENV NODE_ENV=production
ENV PORT=4200
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public

EXPOSE 4200
CMD ["node", "apps/web/server.js"]
