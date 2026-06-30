# Setup

## 1. Install dependencies

```bash
npm install
```

## 2. Environment variables

```bash
cp .env.example .env
```

Fill in:
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` — from your Supabase project settings (Public/anon key, safe for the browser).
- `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` — same values, used as the SSR fallback.
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase project settings → service role key. **Server-only, never commit, never expose to the browser.**
- `INITIAL_ADMIN_SECRET` — a long random value (`openssl rand -hex 32`). Required to claim the first admin account. Keep it secret; you can rotate/remove it after the first admin is created (existing admins keep working — it's only checked by `claimFirstAdmin`).
- `LOVABLE_API_KEY` / `RESEND_API_KEY` / `EMAIL_FROM` — optional, only needed to actually send order-status emails. Without these, emails are still recorded in the `email_notifications` table with `status = 'pending'`.

## 3. Database

Apply migrations in `supabase/migrations/` in order, via the Supabase CLI or dashboard SQL editor:

```bash
supabase db push
```

## 4. Storage bucket

Confirm a **private** bucket named `payment-receipts` exists in Supabase Storage (the latest migration forces `public = false` on it if it already exists, but the bucket itself must be created once via the Supabase dashboard/CLI if it doesn't exist yet).

## 5. Claim the first admin

1. Sign up a regular account from `/auth`.
2. Go to `/admin`.
3. Enter the `INITIAL_ADMIN_SECRET` value when prompted. This only works once — it fails for everyone after the first admin is created.

## 6. Run

```bash
npm run dev
```

## Tests

```bash
npm test
```
