# Northspan Quote

Contractors turn a job walkthrough into a customer quote. Rooms hold labor and material lines. A server calculator prices every line in integer cents, applies markup and tax in basis points, and stores the subtotal, tax, and total. A template writes the customer letter from those saved facts. The app does not collect payment.

Website: https://imrandev.bd

## Stack

Next.js 15 App Router, TypeScript, Tailwind, Prisma with SQLite, bcryptjs passwords, and jose JWT sessions in an httpOnly cookie. Roles and permissions live in the database. Background work uses the `Job` table. There is no Redis and no paid API.

## Setup

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Copy `.env.example` to `.env` if you need a fresh secret. `JWT_SECRET` must be at least 32 characters. `DATABASE_URL` points at the SQLite file.

`npm run jobs` processes pending jobs, including `QUOTE_BUILD`. The admin Jobs page runs the same worker.

## Calculator

Quantity is kept to thousandths. A line total is `round(quantity × 1000 × unitCents / 1000)` cents. Markup basis points apply to the labor plus material subtotal. Tax basis points apply to subtotal plus markup. The quote row stores those integers. The letter repeats the same figures and does not recompute a second price.

`quoteWriterEnabled` is a workspace setting. When it is off, the job still saves the totals and skips the customer letter.

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | admin@quotes.test | Admin12345! |
| STAFF | staff@quotes.test | Staff12345! |
| USER | user@quotes.test | User12345! |

Contractors use `/app`. Estimators and administrators use `/admin`. Staff cannot edit roles or delete users.

## Routes

Public pages cover home, about, features, pricing, blog, contact, sign-in, register, privacy, terms, 403, and the server-error page. Unknown addresses use the 404 screen. Render failures use `error.tsx`.

The contractor desk covers the dashboard, clients, projects, line items, quote generation, profile, and settings. The admin desk covers charts, users, roles, clients, projects, quotes with CSV export, audit, jobs, settings, blog, notifications, messages, testimonials, pricing, and media.

## Contact
Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
