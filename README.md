# ResolveDesk

A mini support ticket tracker: landing page, dashboard, REST API and SQLite database.

## Run it

Needs Node.js 20.19+ or 22.12+, and internet access for the first install.

```bash
npm run setup      # installs both apps, generates Prisma client, creates server/dev.db
npm run api        # terminal 1: http://localhost:4000
npm run web        # terminal 2: http://localhost:5173
npm test           # API tests on a throwaway database
```

Defaults work without any `.env`. To change ports or URLs, copy `server/.env.example` and `client/.env.example` to `.env`.

## Architecture

```
client/  React + Vite + Tailwind
  pages/      Landing, Dashboard
  components/ ticket form, details drawer, insights, badges
  services/   api.js (the only place that calls fetch)
  hooks/      useTickets
  effects/    custom animation components
server/  Express 5 + Prisma 7 + SQLite (libSQL adapter)
  routes -> controllers -> services -> Prisma
  middleware/ validation (Zod), central error handler
  prisma/     schema and SQL migration
```

## API

| Method | Path | Notes |
|---|---|---|
| POST | /api/tickets | 201; status is always Open |
| GET | /api/tickets | `?status=`, `?q=`, `?sort=newest|oldest` |
| GET | /api/tickets/:id | 404 if missing |
| PATCH | /api/tickets/:id | body `{ "status": "..." }` only |
| DELETE | /api/tickets/:id | |

Responses are `{ success, data }` or `{ success: false, message, errors? }`.

## Validation and security

- Server-side Zod validation: trimming, length limits (150 / 5000), allowed values, unknown fields rejected, numeric IDs.
- Database CHECK constraints repeat the important rules.
- Prisma parameterizes queries; writable fields are picked explicitly.
- Helmet headers, CORS limited to one origin, 32 kB body limit, no stack traces sent to clients.
- React escapes all ticket text.

## Assumptions and limits

- No authentication (excluded by the brief), so do not expose this publicly.
- No pagination or rate limiting. Fine for a demo; add both for real traffic.
- Migrations are applied by `npm run db:setup`, which runs the SQL file directly. Prisma Migrate's history table is not used.
- The animation components are custom code, not React Bits.
