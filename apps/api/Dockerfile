FROM node:24-alpine AS base

WORKDIR /app
RUN npm install --global pnpm@12.29.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/package.json
FROM base AS dependencies
RUN pnpm install --frozen-lockfile

FROM dependencies AS build
COPY apps/api ./apps/api
RUN pnpm --filter @dr-device/api build

FROM dependencies AS development
COPY apps/api ./apps/api
WORKDIR /app/apps/api
EXPOSE 3000
CMD ["sh", "-c", "pnpm migration:run && pnpm start:dev"]

FROM base AS production-dependencies
RUN pnpm install --frozen-lockfile --prod

FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=production-dependencies /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY apps/api/package.json ./apps/api/package.json
WORKDIR /app/apps/api
EXPOSE 3000
CMD ["sh", "-c", "./node_modules/.bin/typeorm -d dist/infrastructure/database/data-source-cli.js migration:run && node dist/main.js"]
