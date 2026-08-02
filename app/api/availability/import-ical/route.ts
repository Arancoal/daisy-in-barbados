import { NextRequest, NextResponse } from "next/server";
import { readListing, updateListing } from "@/lib/data";

function parseDateToken(value: string): Date | null {
  const m = value.match(/(\d{4})(\d{2})(\d{2})/);
  if (!m) return null;
  const [, y, mo, d] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function extractBlockedDatesFromIcal(icalText: string): string[] {
  const lines = icalText
    .replace(/\r/g, "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

  const blockedDates = new Set<string>();

  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].startsWith("BEGIN:VEVENT")) continue;

    let start: Date | null = null;
    let end: Date | null = null;

    while (i < lines.length && !lines[i].startsWith("END:VEVENT")) {
      const line = lines[i];

      if (line.startsWith("DTSTART")) {
        const token = line.split(":").slice(1).join(":");
        start = parseDateToken(token);
      }

      if (line.startsWith("DTEND")) {
        const token = line.split(":").slice(1).join(":");
        end = parseDateToken(token);
      }

      i += 1;
    }

    if (!start || !end) continue;

    // iCal DTEND is exclusive for all-day events; block dates up to day before.
    const cursor = new Date(start);
    while (cursor < end) {
      blockedDates.add(formatDateUTC(cursor));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  return Array.from(blockedDates).sort();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const icalUrl = typeof body?.icalUrl === "string" ? body.icalUrl.trim() : "";
  const mode = body?.mode === "replace" ? "replace" : "merge";

  if (!icalUrl || !/^https?:\/\//i.test(icalUrl)) {
    return NextResponse.json({ error: "Valid iCal URL is required" }, { status: 400 });
  }

  try {
    const response = await fetch(icalUrl, { cache: "no-store" });
    if (!response.ok) {
      return NextResponse.json({ error: "Could not fetch iCal URL" }, { status: 400 });
    }

    const text = await response.text();
    const importedDates = extractBlockedDatesFromIcal(text);

    const listing = await readListing();
    const existing = listing.blockedDates || [];
    const nextBlockedDates =
      mode === "replace"
        ? importedDates
        : Array.from(new Set([...existing, ...importedDates])).sort();

    const updated = await updateListing({ blockedDates: nextBlockedDates });

    return NextResponse.json({
      ok: true,
      importedCount: importedDates.length,
      blockedDates: updated.blockedDates
    });
  } catch {
    return NextResponse.json({ error: "Failed to import iCal" }, { status: 500 });
  }
}
