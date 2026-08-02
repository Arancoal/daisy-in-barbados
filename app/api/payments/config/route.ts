import { NextRequest, NextResponse } from "next/server";

function normalizeBaseUrl(value: string | undefined): string {
  if (!value) return "";
  return value.replace(/\/$/, "");
}

export async function GET(req: NextRequest) {
  const envBase = normalizeBaseUrl(process.env.SITE_BASE_URL);
  const requestBase = normalizeBaseUrl(req.nextUrl.origin);

  const preferredBase = envBase || requestBase;

  return NextResponse.json({
    siteBaseUrl: preferredBase,
    siteBaseConfigured: Boolean(envBase),
    successUrlDefault: `${preferredBase}/?payment=success`,
    cancelUrlDefault: `${preferredBase}/?payment=cancelled`,
    webhookUrl: `${preferredBase}/api/payments/webhook`
  });
}
