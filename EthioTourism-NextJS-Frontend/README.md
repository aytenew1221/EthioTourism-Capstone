# EthioTourism Next.js Frontend

Independent Next.js UI for the EthioTourism platform. The REST API, authentication and PostgreSQL access live in the separate `EthioTourism-NestJS-Backend` project.

## Requirements

- Node.js 20.9+ (Node 22/24 recommended)
- NestJS backend running at `http://localhost:3001`

## Setup

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

## Backend connection

Set `BACKEND_URL` in `.env.local` to the NestJS server origin (no `/api` suffix). `next.config.mjs` proxies browser `/api/*` requests to NestJS, preserving same-origin session cookies. Server-rendered pages use the same backend origin and forward the incoming session cookie.

For deployment, set `BACKEND_URL` to the private/reachable NestJS API origin at build/runtime. Do not put database credentials or `SESSION_SECRET` in the frontend environment.

## Included

- Next.js App Router pages and layouts
- React UI components
- Static destination content and public images
- Server-side NestJS session lookup helper

No Next.js API handlers, Prisma client, database schema, or database credentials are included in this frontend package.
