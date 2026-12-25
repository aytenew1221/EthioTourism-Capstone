# EthioTourism NestJS Backend

Standalone NestJS REST API for the EthioTourism Next.js frontend.

## Architecture

- NestJS 11 / TypeScript REST API (`src/`)
- PostgreSQL through Prisma 6.19.3 (`prisma/schema.prisma`)
- Existing schema and migration history copied from the original project
- Existing session cookie name and HMAC token format retained: `ethio_tourism_session`
- Existing `scrypt:<salt>:<hash>` password hashes remain compatible
- API prefix: `/api`

## Setups

```powershell
Copy-Item .env.example .env
# Edit DATABASE_URL. Copy the SAME SESSION_SECRET from the existing Tourism .env.local
# to keep existing session cookies valid; it must be at least 32 bytes.
npm install
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
```

API: `http://localhost:3001/api`

## Frontend connection

In the Next.js frontend `.env.local` set:

```env
BACKEND_URL=http://localhost:3001
```

The frontend Next.js rewrite proxies `/api/*` to this API. This preserves same-origin session cookies while keeping the backend independently deployable. In production set `BACKEND_URL` to the private/reachable NestJS origin.

## Existing data

Use the same PostgreSQL database and existing Prisma migrations. Copy the exact existing `SESSION_SECRET` value from the old Next.js `.env.local` into this backend `.env`; changing it invalidates all existing login sessions. Do not run `prisma migrate reset` and do not delete the database. Run `prisma migrate deploy` only after checking the configured database URL.

## Implemented controller groups

- `/api/auth`: register, login, logout, current user, staff status, password change, email verification
- `/api/destinations`: public visibility, destination management
- `/api/bookings`: create, list, scoped detail, status updates, feedback
- `/api/organizations` and `/api/organizations/relationships`
- `/api/payments`, `/api/payments/refunds`, `/api/payment-recipients`
- `/api/transport`, `/api/transport/payments`
- `/api/accommodations`
- `/api/favorites`, `/api/notifications`
- `/api/admin`, `/api/admin/health`, `/api/admin/backups`

## Security notes

- Customer booking reads are owner-scoped; staff reads are organization-scoped; admin can read across organizations.
- Unpublished and archived destinations are hidden from public list and booking creation.
- Payment submissions remain pending and are never automatically marked as paid. Demo requests are simulated only.
- Admin-only operations are checked server-side.
- Rate limiting in the current auth controller is in-process; deploy behind a shared rate limiter for multi-instance production.
- Review all deployment secrets, payment workflows, email delivery and operational backup provider integration before production.
