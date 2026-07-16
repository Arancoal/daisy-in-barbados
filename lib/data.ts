import fs from "fs";
import path from "path";

const DATA_PATH = path.join(process.cwd(), "data", "listing.json");

export type Comp = {
  name: string;
  area: string;
  price: number;
  bedrooms: number;
  baths: number;
  hasPool: boolean;
  distanceKm: number;
};

export type Testimonial = {
  name: string;
  location: string;
  quote: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type MarketingContent = {
  heroBadge: string;
  heroHeadline: string;
  heroIntro: string;
  highlightWalkText: string;
  valueProps: Array<{ title: string; body: string }>;
  whatsappNumber: string;
  callNumber: string;
  testimonials: Testimonial[];
  faq: FaqItem[];
};

export type PaymentSettings = {
  provider: "inquiry_only" | "stripe_checkout";
  enabled: boolean;
  paymentLabel: string;
  stripePriceId: string;
  successUrl: string;
  cancelUrl: string;
};

export type AdminAccess = {
  allowedEmails: string[];
};

export type Inquiry = {
  id: string;
  name: string;
  email: string;
  message: string;
  date: string;
  source: "form" | "stripe_checkout";
  paymentStatus: "none" | "pending" | "paid" | "failed";
  paymentProvider?: "stripe";
  paymentAmount?: number;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  paidAt?: string;
};

export type Listing = {
  title: string;
  tagline: string;
  location: string;
  host: { name: string; isSuperhost: boolean; yearsHosting: number };
  rating: number;
  reviewCount: number;
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  hasPool: boolean;
  heroImages: string[];
  description: string;
  amenities: string[];
  houseRules: string[];
  pricing: {
    currency: string;
    basePrice: number;
    weekendPrice: number;
    cleaningFee: number;
    minNights: number;
    lastUpdated: string;
  };
  pricingMode: "manual" | "api";
  rateApi: { provider: string; listingId: string };
  poolPremiumPct: number;
  comps: Comp[];
  blockedDates: string[];
  marketing: MarketingContent;
  payments: PaymentSettings;
  adminAccess: AdminAccess;
  inquiries: Inquiry[];
};

export function readListing(): Listing {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw);
}

export function writeListing(data: Listing) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export function updateListing(patch: Partial<Listing>): Listing {
  const current = readListing();
  const next = { ...current, ...patch };
  writeListing(next);
  return next;
}

export function appendInquiry(inquiry: Inquiry): Listing {
  const listing = readListing();
  listing.inquiries.push(inquiry);
  writeListing(listing);
  return listing;
}

export function updateInquiryById(
  inquiryId: string,
  patch: Partial<Inquiry>
): { listing: Listing; found: boolean } {
  const listing = readListing();
  const idx = listing.inquiries.findIndex((q) => q.id === inquiryId);
  if (idx === -1) {
    return { listing, found: false };
  }

  listing.inquiries[idx] = { ...listing.inquiries[idx], ...patch };
  writeListing(listing);
  return { listing, found: true };
}
