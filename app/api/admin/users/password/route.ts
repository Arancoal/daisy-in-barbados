import { NextRequest, NextResponse } from "next/server";
import { readListing, updateListing } from "@/lib/data";
import { createPasswordHash } from "@/lib/password";

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

  if (!email || !newPassword) {
    return NextResponse.json({ error: "Email and new password are required" }, { status: 400 });
  }

  if (newPassword.length < 10) {
    return NextResponse.json({ error: "New password must be at least 10 characters" }, { status: 400 });
  }

  const listing = await readListing();
  const allowedEmails = (listing.adminAccess?.allowedEmails || [])
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

  if (!allowedEmails.includes(email)) {
    return NextResponse.json({ error: "Email is not in the allowed admin list" }, { status: 400 });
  }

  const existingUsers = listing.adminAccess?.adminUsers || [];
  const nextUsers = [...existingUsers];
  const idx = nextUsers.findIndex((x) => x.email.trim().toLowerCase() === email);

  const nextUser = {
    email,
    passwordHash: createPasswordHash(newPassword),
    active: true
  };

  if (idx >= 0) {
    nextUsers[idx] = nextUser;
  } else {
    nextUsers.push(nextUser);
  }

  await updateListing({
    adminAccess: {
      ...(listing.adminAccess || { allowedEmails: [] }),
      adminUsers: nextUsers
    }
  });

  return NextResponse.json({ ok: true });
}
