# SOLÉRA — Luxury Scented Candle E-Commerce Platform

**"Scent Your Moments."**

A responsive full-stack scented candle storefront built with React, TypeScript, Tailwind CSS v4, Express, and a persistent backend store (`data/solera-db.json`), accompanied by ready-to-apply Supabase PostgreSQL migrations, RLS policies, and webhook verification helpers inside `/supabase`.

## Note on Backend Mode

Cloud SQL provisioning was declined during setup, so this live preview runs on the integrated **Express + persistent server-side JSON store** (`server.ts` + `server/store.ts`) with full authentication (`scrypt` password hashing, `HttpOnly` sessions), server-side pricing, coupon validation, inventory decrementing, review moderation, admin product CRUD, and confined image uploads.

When you are ready to connect your own **Supabase** project:
1. Run `supabase/migrations/001_solera_schema.sql` and `supabase/migrations/002_rls_policies.sql` in the Supabase SQL Editor.
2. Create public storage buckets named `product-images`, `collection-images`, and `homepage-banners`.
3. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in your deployment environment (see `.env.example`).
4. Deploy `supabase/functions/razorpay-webhook/index.ts` and configure `RAZORPAY_WEBHOOK_SECRET`.

## First-Run Admin Studio Setup

No administrator password is hardcoded in the repository. Visit `/admin` to complete the one-time **Claim Admin Studio** setup form (locks permanently once claimed), or set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your environment secrets.

## Payment Integration (Razorpay)

- Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` on the server to enable verified online payment confirmation.
- Without live keys, Razorpay checkout saves orders safely in `test_pending` status and Cash on Delivery (configurable in `/admin/content`) confirms orders immediately.
- Order totals, discounts, shipping, GST, and inventory decrements are always calculated on the server.

## Sample Coupons

- `SOLERA10` — 10% off orders ₹1,500+ (capped at ₹600)
- `WELCOME250` — ₹250 off orders ₹1,200+
- `RITUAL500` — ₹500 off orders ₹3,500+

## Scripts

- `npm run dev` — Starts Express + Vite middleware server on port `3000`
- `npm run build` — Builds the production frontend bundle
- `npm start` — Runs the production Express server (`server.ts`)
- `npm run lint` — Runs TypeScript type checking
