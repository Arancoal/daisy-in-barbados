import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { appendInquiry, readListing, updateInquiryById } from "@/lib/data";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const listing = readListing();
  const { payments } = listing;

  if (payments.provider !== "stripe_checkout" || !payments.enabled || !payments.stripePriceId) {
    return NextResponse.json({ error: "Card checkout is not enabled" }, { status: 400 });
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    return NextResponse.json({ error: "Missing STRIPE_SECRET_KEY" }, { status: 500 });
  }

  const stripe = new Stripe(stripeSecret, { apiVersion: "2025-08-27.basil" });

  const guestName = typeof body?.guestName === "string" ? body.guestName : "Guest";
  const guestEmail = typeof body?.guestEmail === "string" ? body.guestEmail : undefined;
  const guestMessage =
    typeof body?.message === "string" && body.message.trim().length > 0
      ? body.message.trim()
      : "Card checkout started from booking form";
  const inquiryId = crypto.randomUUID();

  appendInquiry({
    id: inquiryId,
    name: guestName,
    email: guestEmail || "unknown@example.com",
    message: guestMessage,
    date: new Date().toISOString(),
    source: "stripe_checkout",
    paymentStatus: "pending",
    paymentProvider: "stripe"
  });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: payments.stripePriceId, quantity: 1 }],
      success_url: payments.successUrl,
      cancel_url: payments.cancelUrl,
      customer_email: guestEmail,
      metadata: {
        listingTitle: listing.title,
        guestName,
        inquiryId
      }
    });

    updateInquiryById(inquiryId, { stripeSessionId: session.id });

    return NextResponse.json({ checkoutUrl: session.url });
  } catch {
    updateInquiryById(inquiryId, { paymentStatus: "failed" });
    return NextResponse.json({ error: "Could not create checkout session" }, { status: 500 });
  }
}
