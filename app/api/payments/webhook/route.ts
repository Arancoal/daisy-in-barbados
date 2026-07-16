import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { updateInquiryById } from "@/lib/data";

export async function POST(req: NextRequest) {
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json({ error: "Missing Stripe webhook configuration" }, { status: 500 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature" }, { status: 400 });
  }

  const payload = await req.text();
  const stripe = new Stripe(stripeSecret, { apiVersion: "2025-08-27.basil" });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const inquiryId = session.metadata?.inquiryId;

    if (inquiryId) {
      updateInquiryById(inquiryId, {
        paymentStatus: "paid",
        paymentProvider: "stripe",
        paymentAmount: typeof session.amount_total === "number" ? session.amount_total : undefined,
        stripeSessionId: session.id,
        stripePaymentIntentId:
          typeof session.payment_intent === "string" ? session.payment_intent : undefined,
        paidAt: new Date().toISOString()
      });
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    const inquiryId = session.metadata?.inquiryId;
    if (inquiryId) {
      updateInquiryById(inquiryId, {
        paymentStatus: "failed",
        paymentProvider: "stripe",
        stripeSessionId: session.id
      });
    }
  }

  return NextResponse.json({ received: true });
}
