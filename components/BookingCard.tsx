"use client";

import { useState } from "react";
import type { Listing } from "@/lib/data";

export default function BookingCard({ listing }: { listing: Listing }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [checkoutState, setCheckoutState] = useState<"idle" | "loading" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, checkIn, checkOut, guests })
      });
      if (!res.ok) throw new Error("failed");
      setStatus("sent");
      setName("");
      setEmail("");
      setCheckIn("");
      setCheckOut("");
      setGuests(2);
      setMessage("");
    } catch {
      setStatus("error");
    }
  }

  async function startCheckout() {
    if (!name || !email) {
      setCheckoutState("error");
      return;
    }

    setCheckoutState("loading");
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestName: name, guestEmail: email, message, checkIn, checkOut, guests })
      });
      if (!res.ok) throw new Error("checkout failed");
      const data = (await res.json()) as { checkoutUrl?: string };
      if (!data.checkoutUrl) throw new Error("missing checkout url");
      window.location.href = data.checkoutUrl;
    } catch {
      setCheckoutState("error");
    } finally {
      setCheckoutState("idle");
    }
  }

  const { pricing } = listing;
  const stripeEnabled =
    listing.payments.provider === "stripe_checkout" &&
    listing.payments.enabled &&
    Boolean(listing.payments.stripePriceId);

  return (
    <div className="glass-card p-6 sticky top-6">
      <div className="flex items-baseline gap-1 mb-1">
        <span className="text-2xl font-semibold">${pricing.basePrice}</span>
        <span className="text-brand-subtle">/ night</span>
      </div>
      <p className="text-sm text-brand-subtle mb-4">
        Weekend rate ${pricing.weekendPrice} · {pricing.minNights}-night minimum · +${pricing.cleaningFee} cleaning fee
      </p>

      {status === "sent" ? (
        <div className="rounded-lg bg-emerald-50 text-emerald-800 text-sm p-4">
          Thanks{name ? `, ${name}` : ""}! Your request was sent — the host will follow up by email.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="col-span-2 border border-black/15 bg-white/90 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="col-span-2 border border-black/15 bg-white/90 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="border border-black/15 bg-white/90 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="border border-black/15 bg-white/90 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <input
              type="number"
              min={1}
              max={listing.guests}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value) || 1)}
              className="col-span-2 border border-black/15 bg-white/90 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              placeholder="Guests"
            />
          </div>
          <textarea
            required
            placeholder="Dates you're interested in, number of guests, etc."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="w-full border border-black/15 bg-white/90 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          />
          <button
            type="submit"
            disabled={status === "sending"}
            className="w-full bg-brand hover:bg-brand-dark text-white font-medium rounded-lg py-3 transition disabled:opacity-60"
          >
            {status === "sending" ? "Sending…" : "Request to book"}
          </button>
          {stripeEnabled && (
            <button
              type="button"
              onClick={startCheckout}
              disabled={checkoutState === "loading"}
              className="w-full border border-brand/40 hover:bg-white text-brand font-medium rounded-lg py-3 transition disabled:opacity-60"
            >
              {checkoutState === "loading" ? "Redirecting…" : listing.payments.paymentLabel}
            </button>
          )}
          {checkoutState === "error" && (
            <p className="text-xs text-red-600">Add your name and email, then try card checkout again.</p>
          )}
          {status === "error" && (
            <p className="text-sm text-red-600">Something went wrong — please try again.</p>
          )}
          <p className="text-xs text-brand-subtle text-center">
            {stripeEnabled ? "Card payments are securely processed by Stripe." : "You won't be charged yet"}
          </p>
        </form>
      )}
    </div>
  );
}
