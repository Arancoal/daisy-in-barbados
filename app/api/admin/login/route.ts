import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { readListing } from "@/lib/data";
import { checkPassword } from "@/lib/password";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body?.password;
  const listing = await readListing();

  const configuredEmails = listing.adminAccess?.allowedEmails || [];
  const allowedEmails = configuredEmails.map((x) => x.trim().toLowerCase()).filter(Boolean);

  const hasAllowlist = allowedEmails.length > 0;
  if (hasAllowlist && !email) {
    return NextResponse.json({ error: "Admin email is required" }, { status: 400 });
  }

  // First-run fallback: if allowlist is empty, allow password-only login.
  if (hasAllowlist && !allowedEmails.includes(email)) {
    return NextResponse.json({ error: "This email is not allowed for admin access" }, { status: 403 });
  }

  const adminUsers = listing.adminAccess?.adminUsers || [];
  const matchedUser = adminUsers.find(
    (user) => user.email.trim().toLowerCase() === email && user.active !== false
  );

  const passwordValid =
    typeof password === "string" &&
    (matchedUser
      ? checkPassword(password, { passwordHash: matchedUser.passwordHash })
      : checkPassword(password, { passwordHash: listing.adminAccess?.passwordHash }));

  if (!passwordValid) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const sessionEmail = email || "first-run-admin@local";
  const token = await createSessionToken(sessionEmail);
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
