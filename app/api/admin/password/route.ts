import { NextRequest, NextResponse } from "next/server";
import { readListing, updateListing } from "@/lib/data";
import { checkPassword, createPasswordHash } from "@/lib/password";

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: "Current and new password are required" }, { status: 400 });
  }

  if (newPassword.length < 10) {
    return NextResponse.json({ error: "New password must be at least 10 characters" }, { status: 400 });
  }

  const listing = await readListing();
  const isValidCurrent = checkPassword(currentPassword, {
    passwordHash: listing.adminAccess?.passwordHash
  });

  if (!isValidCurrent) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 });
  }

  const nextAccess = {
    ...(listing.adminAccess || { allowedEmails: [] }),
    passwordHash: createPasswordHash(newPassword)
  };

  await updateListing({ adminAccess: nextAccess });

  return NextResponse.json({ ok: true });
}
