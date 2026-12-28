# Meal Mate backend

This is the Express API for the Meal Mate app. Supabase provides PostgreSQL
and authentication; Express is the application API layer. The API validates
requests and uses the signed-in user's access token for database calls, so the
database row-level security policies remain active. No service-role key is
used by the API or exposed to the app.

## Requirements and setup

- Node.js 20+
- A Supabase project, or Docker and the Supabase CLI for local development

From this directory:

```sh
npm install
cp .env.example .env
```

Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `.env`. The anon key is a public
key; keep project secrets out of source control. Add comma-separated app
origins to `CORS_ORIGIN`.

Apply the SQL schema to a local Supabase stack:

```sh
supabase start
supabase db reset
```

Or link a hosted Supabase project and apply the migrations:

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Run the API in development and production:

```sh
npm run dev
npm run build
npm start
```

## API structure

- `src/app.ts`: Express setup, security middleware, routing, and errors.
- `src/modules/`: auth, records, utility allocation, and reports.
- `src/middleware/`: bearer-token verification and request/error handling.
- `src/config/`: validated environment and Supabase client configuration.
- `supabase/migrations/`: PostgreSQL tables, RLS, triggers, and RPCs.

The API listens on port `4000` by default. `GET /health` is public.

## API routes

All routes except health and `/api/v1/auth/*` require
`Authorization: Bearer <supabase-access-token>`.

- `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`,
  `POST /api/v1/auth/refresh`
- `GET/PATCH /api/v1/profile`
- `GET /api/v1/messes`
- `GET/POST/PATCH/DELETE /api/v1/members`
- `GET/POST/PATCH/DELETE /api/v1/daily-meals`
- `GET/POST/PATCH/DELETE /api/v1/guest-meals`
- `GET/POST/PATCH/DELETE /api/v1/market-purchases`
- `GET/POST/PATCH/DELETE /api/v1/payments`
- `GET/POST/PATCH/DELETE /api/v1/utility-types`
- `GET/POST/PATCH/DELETE /api/v1/utility-bills`
- `POST /api/v1/utility-bills/:id/allocate`
- `GET /api/v1/utility-dues`
- `GET /api/v1/reports/monthly?mess_id=<uuid>&month=YYYY-MM-DD`

List routes require `mess_id` and accept `limit` and `offset`. Delete endpoints
create tombstones rather than physically deleting rows. Supabase RLS ensures a
user can only access data for messes they own.

## Domain rules

- One owner manages a mess; members are records and do not need login accounts.
- Meal rate is monthly market spending divided by recorded meals; guest meals
  count against their host member.
- The owner explicitly selects utility-share members for each bill.
  `allocate_utility_bill` divides the amount equally and handles leftover cents
  deterministically.
- General payments apply against the combined monthly member balance, not an
  individual utility bill.
- Offline synchronization still needs a local frontend database and outbox.
  This API accepts client-generated UUIDs so queued records can be retried.

## Security notes

- Express verifies access tokens with Supabase Auth before allowing protected
  routes.
- Each database request carries the user's token, keeping PostgreSQL RLS in
  force. Never add a service-role key to `.env` or the mobile app.
- Inputs are validated with Zod; errors use a consistent JSON envelope.
- Helmet, CORS allowlisting, request-size limits, and auth rate limiting are
  enabled.

The frontend has not been changed or wired to these endpoints.
