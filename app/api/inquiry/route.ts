import { NextRequest, NextResponse } from "next/server";
import { appendInquiry } from "@/lib/data";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.name || !body?.email || !body?.message) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  appendInquiry({
    id: crypto.randomUUID(),
    name: body.name,
    email: body.email,
    message: body.message,
    date: new Date().toISOString(),
    source: "form",
    paymentStatus: "none"
  });

  return NextResponse.json({ ok: true });
}
