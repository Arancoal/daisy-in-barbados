import { NextResponse } from "next/server";
import Stripe from "stripe";
import { readListing } from "@/lib/data";

export async function POST() {
  const listing = await readListing();
  const { payments } = listing;

  if (payments.provider !== "stripe_checkout") {
    return NextResponse.json({ ok: false, error: "Stripe Checkout is not selected in Payments settings" }, { status: 400 });
  }

  if (!payments.stripePriceId) {
    return NextResponse.json({ ok: false, error: "Missing Stripe Price ID" }, { status: 400 });
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    return NextResponse.json({ ok: false, error: "Missing STRIPE_SECRET_KEY" }, { status: 500 });
  }

  const stripe = new Stripe(stripeSecret, { apiVersion: "2025-08-27.basil" });

  try {
    const price = await stripe.prices.retrieve(payments.stripePriceId, {
      expand: ["product"]
    });

    const productName =
      typeof price.product === "object" && price.product && "name" in price.product
        ? String(price.product.name)
        : "Unknown product";

    const webhookUrl = `${(process.env.SITE_BASE_URL || "").replace(/\/$/, "")}/api/payments/webhook`;

    return NextResponse.json({
      ok: true,
      productName,
      priceId: price.id,
      currency: price.currency,
      unitAmount: price.unit_amount,
      recurring: Boolean(price.recurring),
      webhookUrlHint: webhookUrl || null
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not verify Stripe Price ID. Check the key and price id." },
      { status: 400 }
    );
  }
}
