import { NextRequest, NextResponse } from "next/server";
import { readListing, updateListing } from "@/lib/data";

// Force dynamic: this route reads a file on disk that changes at runtime
// (via PUT from the admin panel), so it must never be statically cached.
export const dynamic = "force-dynamic";

export async function GET() {
  const listing = await readListing();
  return NextResponse.json(listing);
}

export async function PUT(req: NextRequest) {
  const patch = await req.json().catch(() => null);
  if (!patch || typeof patch !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const updated = await updateListing(patch);
  return NextResponse.json(updated);
}
