# Daisy in Barbados — direct booking site

A standalone website for this Airbnb listing, with a password-protected admin panel and a rate-suggestion tool. Built with Next.js, TypeScript, and Tailwind CSS.

## What's included

- **Public site** (`/`) — Airbnb-style hero gallery, description, amenities, house rules, and a booking-inquiry form (visitors submit their dates/contact info; it doesn't take payments or sync a live calendar to Airbnb).
- **Admin panel** (`/admin`, password-protected):
  - **Pricing** — base rate, weekend rate, cleaning fee, minimum nights.
  - **Availability** — manually block dates or import blocked dates from an Airbnb iCal feed.
  - **Photos** — add/remove/reorder image URLs, first one is the hero image.
  - **Description & Amenities** — edit listing copy, amenity list, and a "has pool" flag.
  - **Marketing** — edit hero text, WhatsApp/call buttons, Why Book Direct cards, testimonials, and FAQ.
  - **Admin Access** — manage allowed admin email(s) that are permitted to sign in and edit.
  - **Per-admin passwords** — assign individual passwords to specific allowed admin emails.
  - **Password Reset** — rotate the shared admin password directly from Admin Access (current password required).
  - **Payments** — keep inquiry-only mode or enable Stripe Checkout (hosted card payment button).
  - **Inquiries** — search/filter all leads and payment statuses, then export CSV.
  - **Rate Suggestions** — see below.
  - In production (Vercel + Upstash Redis), all changes persist in Redis with no rebuild/redeploy needed to change pricing/content.

## Rate suggestions: important note on Airbnb scraping

You can't legally or reliably scrape Airbnb's own site for competitor prices — it's against their Terms of Service, and their bot-detection blocks automated requests anyway. So this doesn't do that. Instead there are two supported approaches, switchable from the **Rate Suggestions** tab:

1. **Manual comps (works out of the box).** You type in a handful of nearby competitor listings — name, price, bedrooms, bathrooms, pool, distance — the same way you'd note them down after browsing Airbnb yourself. The app averages the comps with a similar bedroom count and, since this property has no pool, automatically discounts any comp that does have one (a configurable %, default 10%) before averaging — so the suggestion is apples-to-apples. Five example comps near Foul Bay are pre-loaded to show how it works; replace them with real ones.

2. **A licensed rate-intelligence API (optional upgrade).** Services like [PriceLabs](https://www.pricelabs.co), Beyond Pricing, or AirDNA legally aggregate short-term-rental market data and expose it via API — this is the legitimate version of what a scraper would try to do. The codebase has an adapter ready for this in `lib/pricing.ts` (`callProviderApi`). To wire it up:
   1. Sign up for one of those services and get API credentials for this listing.
   2. Add `RATE_API_PROVIDER`, `RATE_API_KEY`, and `RATE_API_LISTING_ID` to `.env.local`.
   3. Fill in the real request/response handling in `callProviderApi` (there's a commented example for PriceLabs' Customer API — see `help.pricelabs.co` for their current endpoint docs, since exact fields can change).
   4. Set the pricing mode to "Connected API" in the Rate Suggestions tab.

   Until that's wired up, selecting "Connected API" mode will just fall back to the manual comps calculation.

## Getting started locally

```bash
npm install
cp .env.local.example .env.local   # then edit the values below
npm run dev
```

Edit `.env.local`:

```
ADMIN_PASSWORD=pick-a-real-password
SESSION_SECRET=any-long-random-string
STRIPE_SECRET_KEY=sk_live_or_test_key_here
RESEND_API_KEY=re_xxx
NOTIFY_EMAIL_FROM=bookings@daisyinbarbados.com
NOTIFY_EMAIL_TO=owner@example.com,client@example.com
SITE_BASE_URL=https://daisyinbarbados.com
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```

Then in `/admin` -> `Admin Access`, add one or more allowed admin emails. Login requires both:

- approved admin email
- admin password

Password management:

- To rotate/reset the admin password, go to `/admin` -> `Admin Access` -> `Reset admin password`.
- The reset stores a secure hash in data storage and takes priority over `ADMIN_PASSWORD` afterward.
- To assign a password for one specific admin email, use `/admin` -> `Admin Access` -> `Per-admin passwords`.

If you enable Stripe Checkout in the admin panel:

1. Create a Price in Stripe and copy its `price_...` ID.
2. In `/admin` -> Payments, switch to Stripe Checkout.
3. Paste the Price ID and your success/cancel URLs.
4. Set env vars `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
5. In Stripe, point a webhook endpoint to `/api/payments/webhook` and subscribe to:
  - `checkout.session.completed`
  - `checkout.session.expired`
6. Toggle "Enable card checkout button".

Payment status tracking:

- Starting Stripe Checkout creates a pending inquiry record.
- The webhook marks it as paid (or failed/expired).
- You can view recent inquiry/payment statuses in `/admin` -> Payments.

Email + calendar notifications (optional):

- If `RESEND_API_KEY`, `NOTIFY_EMAIL_FROM`, and `NOTIFY_EMAIL_TO` are set, the app sends:
  - new inquiry notifications
  - payment-received notifications from Stripe webhooks
- If check-in/check-out dates are provided, an `.ics` calendar attachment is included for quick import.

Visit `http://localhost:3000` for the public site and `http://localhost:3000/admin` for the admin panel.

## Deploying

This is a standard Next.js app — it deploys as-is to Vercel, Netlify, Render, or any Node host.

For **Vercel production persistence**, set:

- Environment variables `ADMIN_PASSWORD` and `SESSION_SECRET` (don't reuse the demo values).
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (from Vercel Redis/Upstash integration).

How it works now:

- Local development without Redis env vars: reads/writes `data/listing.json`.
- Vercel with Redis env vars: reads/writes Redis key `listing:data`.
- First Redis run auto-seeds from `data/listing.json`.

## Notes / suggested next steps

- The photos tab takes image URLs; for direct file uploads (drag-and-drop from the host's phone/computer) you'd add an upload endpoint plus storage (e.g. Cloudinary, S3, Vercel Blob).
- Inquiry and payment emails are already wired via Resend if `RESEND_API_KEY`, `NOTIFY_EMAIL_FROM`, and `NOTIFY_EMAIL_TO` are set.
- Airbnb iCal import is available in `/admin` -> `Availability` and can merge or replace blocked dates.
- For stronger multi-user auth, move next to fully separate accounts + MFA (e.g. NextAuth/Auth.js).
