import { NextResponse } from "next/server";
import { readListing } from "@/lib/data";
import { getRateSuggestion } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const listing = await readListing();
  const suggestion = await getRateSuggestion(listing);
  return NextResponse.json(suggestion);
}

// POST is used from the admin panel so it goes through the auth check in
// middleware.ts (GET is intentionally left open in case the public site
// ever wants a read-only "smart pricing" badge).
export async function POST() {
  const listing = await readListing();
  const suggestion = await getRateSuggestion(listing);
  return NextResponse.json(suggestion);
}
