# Dr. Device

This repository is a pnpm monorepo. Applications live under `apps/`:

- `apps/api`: NestJS API and PostgreSQL schema.
- `apps/web`: reserved for the Next.js application.

The backend schema follows `global-spec.md`, including active-only uniqueness for user email and username. Deactivating an account does not delete its linked records.

## Development

Requirements: Node.js 24+, pnpm 12.29.0, and Docker with Compose.

```sh
pnpm install --frozen-lockfile
docker compose -f compose.yaml -f compose.dev.yaml up --build --watch
```

Compose synchronizes backend source changes into the development container and Node.js restarts the API automatically. Package or workspace configuration changes rebuild the container. To run the production-style image locally instead, use `docker compose up --build`.

The API is available at `http://localhost:3000/api/health`; PostgreSQL is exposed on host port 5433 (container port 5432). The credentials in `compose.yaml` are for local development only. Copy `apps/api/.env.example` to `apps/api/.env` when running the API outside Compose.

The API applies pending migrations when its Compose container starts. For a local backend process, run `pnpm migration:run` after configuring its `.env`. To add sample categories, run `pnpm seed:dev`; running the seed repeatedly does not duplicate active categories.

Cloudinary storage uses `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Set them in your shell or local `.env` before uploading files; the health endpoint and database tooling do not require them. Uploads return Cloudinary's immutable `asset_id`, which is the application's file reference. The database stores its delivery URL and `public_id` as metadata. Orders accept JPEG, PNG, and WebP; certifications also accept PDF. Each file is limited to 10 MiB.

Authentication uses `better-auth` mounted at `/api/auth/*` with `HttpOnly` session cookies (`SameSite=Lax`, `Secure` when `NODE_ENV=production`). The API requires `BETTER_AUTH_SECRET` (at least 32 characters), `BETTER_AUTH_URL`, and `FRONTEND_URL` on startup. Migration and storage tools only read `PORT` and `DB_*`. Password reset email delivery is out of scope for issue #5 (`auth.factory.ts` exposes an optional `onPasswordReset` callback, defaulting to a safe no-op without logging tokens).

## Account endpoints

All of them require a session. Requests with a cookie to `/api/auth/*` must also send a trusted `Origin` header (`FRONTEND_URL`).

| Endpoint | Behavior |
|---|---|
| `GET /api/users/me` | Returns the own profile. |
| `PATCH /api/users/me` | Partially updates `name`, `last_name`, `user_name`, `email` and `phone`. Changing `email` requires `current_password` and marks it as unverified. Any other field is rejected. |
| `POST /api/auth/change-password` | Takes `current_password` and `new_password` (8 to 16 characters) and closes every other session. |
| `DELETE /api/users/me` | Soft deletes the account in one transaction: cancels open orders and offers, disconnects provider accounts and closes all sessions. Returns `409` while there is work in progress. |

The native `/api/auth/update-user` route is disabled. Signing in within 30 days of a deletion reactivates the account. A scheduled job runs daily at 03:00 (`America/Argentina/Buenos_Aires`) and sets `is_active = FALSE` on accounts deleted more than 30 days ago, without removing records.

## Checks

Run these commands from the repository root. Integration and API E2E tests start an isolated PostgreSQL container through Docker.

```sh
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm typecheck
pnpm build
```
