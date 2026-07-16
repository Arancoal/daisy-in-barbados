import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { readListing } from "@/lib/data";
import { checkPassword } from "@/lib/password";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body?.password;

  if (!email) {
    return NextResponse.json({ error: "Admin email is required" }, { status: 400 });
  }

  if (typeof password !== "string" || !checkPassword(password)) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const listing = readListing();
  const configuredEmails = listing.adminAccess?.allowedEmails || [];
  const allowedEmails = configuredEmails.map((x) => x.trim().toLowerCase()).filter(Boolean);

  // Legacy fallback so existing installs can still log in before adding an allowlist.
  if (allowedEmails.length > 0 && !allowedEmails.includes(email)) {
    return NextResponse.json({ error: "This email is not allowed for admin access" }, { status: 403 });
  }

  const token = await createSessionToken(email);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12
  });
  return res;
}
