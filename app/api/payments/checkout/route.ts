import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { appendInquiry, readListing, updateInquiryById } from "@/lib/data";
import { sendInquiryCreatedNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const listing = await readListing();
  const { payments } = listing;

  if (payments.provider !== "stripe_checkout" || !payments.enabled || !payments.stripePriceId) {
    return NextResponse.json({ error: "Card checkout is not enabled" }, { status: 400 });
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    return NextResponse.json({ error: "Missing STRIPE_SECRET_KEY" }, { status: 500 });
  }

  const stripe = new Stripe(stripeSecret, { apiVersion: "2025-08-27.basil" });
  const baseUrl = process.env.SITE_BASE_URL || req.nextUrl.origin;
  const successUrl =
    process.env.NODE_ENV === "production" && payments.successUrl.includes("localhost")
      ? `${baseUrl}/?payment=success`
      : payments.successUrl;
  const cancelUrl =
    process.env.NODE_ENV === "production" && payments.cancelUrl.includes("localhost")
      ? `${baseUrl}/?payment=cancelled`
      : payments.cancelUrl;

  const guestName = typeof body?.guestName === "string" ? body.guestName : "Guest";
  const guestEmail = typeof body?.guestEmail === "string" ? body.guestEmail : undefined;
  const guestMessage =
    typeof body?.message === "string" && body.message.trim().length > 0
      ? body.message.trim()
      : "Card checkout started from booking form";
  const checkIn = typeof body?.checkIn === "string" ? body.checkIn : undefined;
  const checkOut = typeof body?.checkOut === "string" ? body.checkOut : undefined;
  const guests = typeof body?.guests === "number" && Number.isFinite(body.guests) ? body.guests : undefined;
  const inquiryId = crypto.randomUUID();

  const nextListing = await appendInquiry({
    id: inquiryId,
    name: guestName,
    email: guestEmail || "unknown@example.com",
    message: guestMessage,
    date: new Date().toISOString(),
    checkIn,
    checkOut,
    guests,
    source: "stripe_checkout",
    paymentStatus: "pending",
    paymentProvider: "stripe"
  });

  const createdInquiry = nextListing.inquiries.find((x) => x.id === inquiryId);
  if (createdInquiry) {
    try {
      await sendInquiryCreatedNotification(nextListing, createdInquiry);
    } catch {
      // Notification failures should not block Stripe checkout.
    }
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: payments.stripePriceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: guestEmail,
      metadata: {
        listingTitle: listing.title,
        guestName,
        checkIn: checkIn || "",
        checkOut: checkOut || "",
        guests: typeof guests === "number" ? String(guests) : "",
        inquiryId
      }
    });

    await updateInquiryById(inquiryId, { stripeSessionId: session.id });

    return NextResponse.json({ checkoutUrl: session.url });
  } catch {
    await updateInquiryById(inquiryId, { paymentStatus: "failed" });
    return NextResponse.json({ error: "Could not create checkout session" }, { status: 500 });
  }
}
