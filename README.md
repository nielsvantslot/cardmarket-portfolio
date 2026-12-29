# CardVault

CardVault is a Pokemon card portfolio tracker built with Next.js.

## What changed

- Filters out TCG Pocket cards from search and hydrated card results.
- Added account-based authentication (register/login/logout).
- Migrated portfolio + sealed products from localStorage to Postgres-backed persistence.
- Added portfolio value snapshots and value-history graph on the portfolio page.
- Added Dockerized Postgres and Prisma ORM setup for development.

## Stack

- Next.js 16
- React 19
- Prisma ORM
- PostgreSQL (Docker)
- Recharts (portfolio history graph)

## Development setup

1. Install dependencies:

```bash
npm install
```

2. Start Postgres:

```bash
npm run db:up
```

3. Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/card_portfolio?schema=public"
AUTH_SECRET="dev-only-change-me-before-production"
```

4. Apply the database migrations:

```bash
npm run prisma:migrate
```

5. Start the app:

```bash
npm run dev
```

## Useful commands

- `npm run db:up` - start local Postgres
- `npm run db:down` - stop local Postgres
- `npm run prisma:migrate` - create/apply schema migrations
- `npm run prisma:generate` - regenerate Prisma client (also runs after `npm install`)
- `npm run prisma:studio` - open Prisma Studio
- `npm test` - run the tests (Node 21 or newer)

## Notes

- Session auth uses an httpOnly cookie signed with `AUTH_SECRET`.
- Login allows 5 attempts per email and IP address, and 50 failed attempts per IP address, every 15 minutes. The IP comes from `X-Forwarded-For`, which Vercel sets; on another host, make sure the proxy overwrites it.
- Registration allows 5 attempts per IP address every hour.
- Portfolios are private until the owner turns on sharing in the settings.
- Portfolio history gets a point when the number of cards or a price you set changes, and otherwise at most one per 24 hours. Points are added when the portfolio page is open.
- For production, rotate `AUTH_SECRET` and use a managed Postgres instance.

## Vercel deployment

1. Provision a hosted Postgres database (Neon, Supabase, Railway, etc.).
2. In Vercel project settings, set environment variables:
	- `DATABASE_URL`
	- `AUTH_SECRET`
3. Deploy. `vercel.json` sets the build command to `npm run vercel-build`, which generates the Prisma client, applies pending migrations and builds the app.

Installing dependencies never touches the database. When hosting somewhere other than Vercel, run `npx prisma migrate deploy` as part of each deploy.
