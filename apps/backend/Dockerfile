FROM node:24-alpine AS base

WORKDIR /app
RUN npm install --global pnpm@12.29.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json ./apps/backend/package.json
FROM base AS dependencies
RUN pnpm install --frozen-lockfile

FROM dependencies AS build
COPY apps/backend ./apps/backend
RUN pnpm --filter @dr-device/backend build

FROM dependencies AS development
COPY apps/backend ./apps/backend
WORKDIR /app/apps/backend
EXPOSE 3000
CMD ["sh", "-c", "pnpm migration:run && pnpm start:dev"]

FROM base AS production-dependencies
RUN pnpm install --frozen-lockfile --prod

FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=production-dependencies /app/apps/backend/node_modules ./apps/backend/node_modules
COPY --from=build /app/apps/backend/dist ./apps/backend/dist
COPY apps/backend/package.json ./apps/backend/package.json
WORKDIR /app/apps/backend
EXPOSE 3000
CMD ["sh", "-c", "./node_modules/.bin/typeorm -d dist/infrastructure/database/data-source-cli.js migration:run && node dist/main.js"]
