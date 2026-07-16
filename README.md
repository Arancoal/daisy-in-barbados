# Daisy in Barbados — direct booking site

A standalone website for this Airbnb listing, with a password-protected admin panel and a rate-suggestion tool. Built with Next.js, TypeScript, and Tailwind CSS.

## What's included

- **Public site** (`/`) — Airbnb-style hero gallery, description, amenities, house rules, and a booking-inquiry form (visitors submit their dates/contact info; it doesn't take payments or sync a live calendar to Airbnb).
- **Admin panel** (`/admin`, password-protected):
  - **Pricing** — base rate, weekend rate, cleaning fee, minimum nights.
  - **Availability** — manually block dates.
  - **Photos** — add/remove/reorder image URLs, first one is the hero image.
  - **Description & Amenities** — edit listing copy, amenity list, and a "has pool" flag.
  - **Marketing** — edit hero text, WhatsApp/call buttons, Why Book Direct cards, testimonials, and FAQ.
  - **Admin Access** — manage allowed admin email(s) that are permitted to sign in and edit.
  - **Payments** — keep inquiry-only mode or enable Stripe Checkout (hosted card payment button).
  - **Inquiries** — search/filter all leads and payment statuses, then export CSV.
  - **Rate Suggestions** — see below.
  - All changes save to `data/listing.json`, which the public site reads from — no rebuild/redeploy needed to change a price.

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
```

Then in `/admin` -> `Admin Access`, add one or more allowed admin emails. Login requires both:

- approved admin email
- admin password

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

Visit `http://localhost:3000` for the public site and `http://localhost:3000/admin` for the admin panel.

## Deploying

This is a standard Next.js app — it deploys as-is to Vercel, Netlify, Render, or any Node host. Two things to set for production:

- Environment variables `ADMIN_PASSWORD` and `SESSION_SECRET` (don't reuse the demo values).
- `data/listing.json` is read/written on the server's local disk. That's fine on a traditional Node server (Render, a VPS, etc.), but **won't persist on serverless platforms with an ephemeral filesystem** (e.g. Vercel's default deploy) — writes from the admin panel would be lost on the next deploy/cold start. If deploying to Vercel, swap `lib/data.ts` for a small hosted database (Vercel KV, Postgres, Supabase, etc.) — the function signatures (`readListing`/`writeListing`/`updateListing`) are the only thing that needs to change; nothing else in the app touches the file directly.

## Notes / suggested next steps

- The photos tab takes image URLs; for direct file uploads (drag-and-drop from the host's phone/computer) you'd add an upload endpoint plus storage (e.g. Cloudinary, S3, Vercel Blob).
- The booking form currently stores inquiries in `listing.json` (`inquiries` array) rather than emailing them — wire up an email service (Resend, Postmark, etc.) in `app/api/inquiry/route.ts` if the host wants email notifications.
- Availability is manual; if you want it to always match the real Airbnb calendar, Airbnb does publish an iCal export URL per listing (Settings → Availability → "Export calendar") that this app could poll and merge into `blockedDates` — that's a legitimate, ToS-friendly way to sync availability (unlike scraping prices).
- Auth is a single shared admin password — fine for one host, but swap for real accounts (e.g. NextAuth) if more than one person needs separate logins.
