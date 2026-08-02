# Daisy in Barbados Admin Handoff

## 1. Initial Admin Login (already preconfigured)

The following admin emails are already allowlisted:
- natescott42@gmail.com
- omarjackman@hotmail.com

Temporary default password (shared):
- DaisyTemp#2026!

On first login, immediately rotate this password in Admin Access.

## 2. Required Security Setup in Vercel

Set these Production environment variables in Vercel:
- ADMIN_PASSWORD: set any temporary value (fallback only)
- SESSION_SECRET: long random secret
- SITE_BASE_URL: https://daisyinbarbados.com
- UPSTASH_REDIS_REST_URL
- UPSTASH_REDIS_REST_TOKEN

For notifications:
- RESEND_API_KEY
- NOTIFY_EMAIL_FROM (verified sender)
- NOTIFY_EMAIL_TO (comma-separated recipients)
- NOTIFY_EMAIL_CC (optional)

For Stripe:
- STRIPE_SECRET_KEY
- STRIPE_WEBHOOK_SECRET

## 3. Admin Panel Access Flow

1. Go to /admin/login
2. Sign in with an allowlisted email + current password
3. Open Admin Access tab
4. Confirm allowlisted emails
5. Set a new strong password with Reset admin password
6. Save password in a password manager

## 4. Stripe Setup (Automated as far as possible)

### A. Create Stripe product and price

1. Open Stripe Dashboard
2. Go to Product Catalog > Add product
3. Name the product (example: Daisy in Barbados Reservation Deposit)
4. Add one price (one-time or recurring)
5. Copy the generated Price ID (format: price_xxx)

### B. Configure in Admin panel

1. Go to Admin > Payments
2. Select Stripe Checkout
3. Enable card checkout button
4. Paste Stripe Price ID
5. Save
6. Click Validate Stripe setup

Expected result:
- Connected product name shown
- Price amount/currency shown
- Webhook URL hint displayed

### C. Configure Stripe webhook

1. In Stripe: Developers > Webhooks > Add endpoint
2. Endpoint URL: https://daisyinbarbados.com/api/payments/webhook
3. Events to send:
   - checkout.session.completed
   - checkout.session.expired
4. Copy signing secret and set STRIPE_WEBHOOK_SECRET in Vercel

## 5. Booking + Inquiry Workflow

Public booking form now captures:
- Name
- Email
- Check-in date
- Check-out date
- Guests
- Message

On submit:
- Inquiry is stored
- Optional notification email is sent
- Optional ICS calendar file is attached when stay dates are present

## 6. Safety Features Enabled

- Admin routes require signed session cookie
- Password verification uses timing-safe checks
- Password resets require current password
- Secure headers are added globally:
  - X-Frame-Options: DENY
  - X-Content-Type-Options: nosniff
  - Referrer-Policy: strict-origin-when-cross-origin
  - Permissions-Policy: camera=(), microphone=(), geolocation=()
- Inquiry validation checks:
  - Valid email format
  - Message length limits
  - Guests bounds
  - Valid check-in/check-out ordering

## 7. Final Smoke Test Checklist (Production)

1. Open https://daisyinbarbados.com
2. Submit inquiry with dates and guests
3. Confirm inquiry appears in Admin > Inquiries
4. Confirm notification email received by both recipients
5. Start card checkout from booking form
6. Complete payment in Stripe test mode
7. Confirm payment status updates to Paid in Admin > Payments
8. Confirm payment notification email is received
9. Confirm both admin emails can sign in
10. Confirm updated password works and old one fails

## 8. Operational Notes

- Keep at least one valid allowlisted admin email at all times
- Rotate admin password on staff changes
- Use Stripe test keys for rehearsal and live keys only for production go-live
- Persistence is now configured for Vercel via Upstash Redis; keep Redis credentials set in all environments
