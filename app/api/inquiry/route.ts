import { NextRequest, NextResponse } from "next/server";
import { appendInquiry } from "@/lib/data";
import { sendInquiryCreatedNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!name || !email || !message) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  if (message.length < 10 || message.length > 1500) {
    return NextResponse.json({ error: "Message must be between 10 and 1500 characters" }, { status: 400 });
  }

  const checkIn = typeof body?.checkIn === "string" ? body.checkIn : undefined;
  const checkOut = typeof body?.checkOut === "string" ? body.checkOut : undefined;
  const guests = typeof body?.guests === "number" && Number.isFinite(body.guests) ? Math.floor(body.guests) : undefined;

  if (typeof guests === "number" && (guests < 1 || guests > 20)) {
    return NextResponse.json({ error: "Guests must be between 1 and 20" }, { status: 400 });
  }

  if (checkIn && checkOut) {
    const start = new Date(`${checkIn}T00:00:00.000Z`);
    const end = new Date(`${checkOut}T00:00:00.000Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return NextResponse.json({ error: "Invalid check-in/check-out dates" }, { status: 400 });
    }
  }

  const listing = await appendInquiry({
    id: crypto.randomUUID(),
    name,
    email,
    message,
    date: new Date().toISOString(),
    checkIn,
    checkOut,
    guests,
    source: "form",
    paymentStatus: "none"
  });

  const inquiry = listing.inquiries[listing.inquiries.length - 1];
  if (inquiry) {
    try {
      await sendInquiryCreatedNotification(listing, inquiry);
    } catch {
      // Notification failures should not block inquiry intake.
    }
  }

  return NextResponse.json({ ok: true });
}
