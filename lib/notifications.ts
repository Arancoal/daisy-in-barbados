import type { Inquiry, Listing } from "@/lib/data";

type EmailTarget = {
  to: string[];
  cc?: string[];
};

function parseEmailList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function getEmailTarget(): EmailTarget | null {
  const to = parseEmailList(process.env.NOTIFY_EMAIL_TO);
  if (to.length === 0) return null;

  const cc = parseEmailList(process.env.NOTIFY_EMAIL_CC);
  return { to, cc: cc.length > 0 ? cc : undefined };
}

function buildInquiryIcs(inquiry: Inquiry, listing: Listing): string | null {
  if (!inquiry.checkIn || !inquiry.checkOut) return null;

  const checkIn = inquiry.checkIn.replace(/-/g, "");
  const checkOut = inquiry.checkOut.replace(/-/g, "");
  const createdAt = new Date(inquiry.date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const uid = `${inquiry.id}@daisyinbarbados.com`;
  const summary = `Booking Inquiry: ${listing.title}`;
  const description = [
    `Guest: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Guests: ${inquiry.guests ?? "n/a"}`,
    `Message: ${inquiry.message}`
  ].join("\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Daisy in Barbados//Booking Inquiry//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${createdAt}`,
    `DTSTART;VALUE=DATE:${checkIn}`,
    `DTEND;VALUE=DATE:${checkOut}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${listing.location}`,
    "STATUS:TENTATIVE",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}

async function sendEmail(subject: string, html: string, icsContent?: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFY_EMAIL_FROM;
  const target = getEmailTarget();

  if (!apiKey || !from || !target) {
    return;
  }

  const body: Record<string, unknown> = {
    from,
    to: target.to,
    cc: target.cc,
    subject,
    html
  };

  if (icsContent) {
    body.attachments = [
      {
        filename: "booking-inquiry.ics",
        content: Buffer.from(icsContent, "utf-8").toString("base64")
      }
    ];
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    throw new Error("Failed to send notification email");
  }
}

export async function sendInquiryCreatedNotification(listing: Listing, inquiry: Inquiry): Promise<void> {
  const subject = `New booking inquiry: ${inquiry.name}`;
  const html = `
    <h2>New inquiry for ${listing.title}</h2>
    <p><strong>Guest:</strong> ${inquiry.name}</p>
    <p><strong>Email:</strong> ${inquiry.email}</p>
    <p><strong>Requested stay:</strong> ${inquiry.checkIn || "n/a"} to ${inquiry.checkOut || "n/a"}</p>
    <p><strong>Guests:</strong> ${inquiry.guests ?? "n/a"}</p>
    <p><strong>Message:</strong><br/>${inquiry.message.replace(/\n/g, "<br/>")}</p>
    <p><strong>Source:</strong> ${inquiry.source}</p>
  `;

  await sendEmail(subject, html, buildInquiryIcs(inquiry, listing) || undefined);
}

export async function sendInquiryPaidNotification(listing: Listing, inquiry: Inquiry): Promise<void> {
  const amount = typeof inquiry.paymentAmount === "number" ? `$${(inquiry.paymentAmount / 100).toFixed(2)}` : "n/a";
  const subject = `Payment received: ${inquiry.name}`;
  const html = `
    <h2>Payment received for ${listing.title}</h2>
    <p><strong>Guest:</strong> ${inquiry.name}</p>
    <p><strong>Email:</strong> ${inquiry.email}</p>
    <p><strong>Amount:</strong> ${amount}</p>
    <p><strong>Paid at:</strong> ${inquiry.paidAt || new Date().toISOString()}</p>
    <p><strong>Inquiry ID:</strong> ${inquiry.id}</p>
  `;

  await sendEmail(subject, html, buildInquiryIcs(inquiry, listing) || undefined);
}
