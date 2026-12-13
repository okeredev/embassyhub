# EmbassyHub — Nigerian E-Services Marketplace & Reseller API Platform

EmbassyHub is a mobile-first Nigerian online cyber café, digital services marketplace, and public B2B reseller API built with **Next.js (App Router, TypeScript)**, **Tailwind CSS + shadcn/ui**, **Supabase (PostgreSQL, Auth, Storage, RLS)**, **Paystack**, **VTU adapters (VTpass / ClubKonnect / Sandbox)**, **Resend**, and **Termii / WhatsApp Cloud API**.

---

## Key Features

- **Public Storefront & SEO Catalogue:** Home page, announcement banner, 8 seeded service categories (~50+ services across WAEC/NECO/NABTEB/NBAIS/JAMB e-PINs, JAMB manual CAPS services, CAC, NIN/BVN, Government/NYSC/Passport, Admissions, Airtime/Data/Electricity/Cable TV, Office typing/printing/CV), official portal links, legal pages, and floating WhatsApp support.
- **Ledger-Backed Naira Wallet:** Integer kobo storage (`BIGINT`), immutable `wallet_transactions` ledger, PostgreSQL row-locked atomic RPCs (`balance_kobo >= 0`), Paystack checkout + HMAC-SHA512 webhook + verify API double-check, configurable Paystack fee pass-through, and manual bank transfer proof uploads.
- **Automatic & Manual Fulfilment:** Dynamic `form_schema` checkout with private Supabase Storage document uploads, automatic VTU delivery (`SandboxVtuProvider`, `VtpassVtuProvider`, `ClubKonnectVtuProvider`) with auto-refund or manual fallback on error, staff job queue (`submitted → processing → completed | failed`), printable/PDF receipts, and email + WhatsApp + in-app alerts.
- **Agent / Reseller Program:** Customer-to-agent upgrade applications, automatic agent wholesale pricing, and configurable discount tiers (`agent_tiers`).
- **Admin Dashboard:** Daily/monthly sales & profit analytics, services CRUD + visual form schema builder, orders queue & staff assignment, bank transfer proof approval/rejection, user search & manual wallet credit/debit with mandatory audit reason, CSV financial/staff reports, system settings, and immutable audit logs.
- **Public Reseller API (`/api/v1/*`):** SHA-256 hashed live (`sk_live_`) & sandbox (`sk_test_`) Bearer keys, permission scopes, IP whitelists, per-key sliding-window rate limits (`X-RateLimit-*`), mandatory `Idempotency-Key` on `POST /api/v1/orders`, HMAC-SHA256 signed webhooks with 5 exponential-backoff retries over 24h, replay logs, OpenAPI 3.1 spec (`/api/openapi.json`), and `/developers` docs with Swagger UI + cURL/JS/PHP/Python examples.

---

## Local Setup

### 1. Prerequisites
- Node.js 20+ (tested on Node 24)
- A Supabase project (Cloud or local Supabase CLI)
- Optional keys for live payments/VTU/notifications (Sandbox & Console modes work out of the box)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_APP_URL` — e.g. `http://localhost:3000` (or production domain)
- `NEXT_PUBLIC_BRAND_NAME` — `EmbassyHub`
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (server-only)
- `PAYSTACK_SECRET_KEY` & `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`
- `VTU_PROVIDER` — `sandbox` | `vtpass` | `clubkonnect`
- `RESEND_API_KEY` & `EMAIL_FROM`
- `WHATSAPP_PROVIDER` — `console` | `termii` | `meta`
- `CRON_SECRET` — Random secret protecting `/api/cron/dispatch-webhooks`

### 4. Apply Database Migrations & Seed Data
Run the SQL files in order against your Supabase Postgres database (via Supabase SQL Editor or `supabase db push`):
1. `supabase/migrations/0001_extensions_and_types.sql`
2. `supabase/migrations/0002_core_tables.sql`
3. `supabase/migrations/0003_api_and_webhook_tables.sql`
4. `supabase/migrations/0004_indexes_and_triggers.sql`
5. `supabase/migrations/0005_wallet_and_order_rpcs.sql`
6. `supabase/migrations/0006_rls_policies.sql`
7. `supabase/migrations/0007_storage_buckets.sql`
8. `supabase/seed.sql`
9. `supabase/migrations/0008_service_images.sql`
10. `supabase/migrations/0009_bvn_and_digital_certs.sql`

### 5. Create Your First Admin Account
1. Register a user normally via `/register`.
2. In the Supabase SQL Editor, promote that user to `admin`:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'your-admin@example.com';
   ```

### 6. Start Development Server
```bash
npm run dev
```

---

## Testing & Verification

```bash
# Run unit tests & /api/v1 contract tests
npm test

# Type check
npm run typecheck

# Lint
npm run lint

# Production build
npm run build
```

---

## Production Deployment (Vercel + Supabase)

1. Push repository to GitHub and import into **Vercel**.
2. Add all variables from `.env.example` into Vercel Project Environment Variables.
3. Configure **Paystack Webhook URL** in your Paystack Dashboard to:
   `https://your-domain.com/api/webhooks/paystack`
4. Configure **Supabase Auth Redirect URLs** to include:
   `https://your-domain.com/auth/callback`
5. `vercel.json` schedules `/api/cron/dispatch-webhooks` every 5 minutes to retry failed webhook deliveries automatically. Set `CRON_SECRET` in Vercel so Vercel Cron authenticates requests cleanly.
