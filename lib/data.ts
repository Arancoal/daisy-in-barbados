import fs from "fs";
import path from "path";
import { Redis } from "@upstash/redis";

const DATA_PATH = path.join(process.cwd(), "data", "listing.json");
const KV_KEY = "listing:data";

let redisClient: Redis | null = null;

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
  passwordHash?: string;
  adminUsers?: Array<{
    email: string;
    passwordHash: string;
    active?: boolean;
  }>;
};

export type Inquiry = {
  id: string;
  name: string;
  email: string;
  message: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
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

function readListingFromFile(): Listing {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw);
}

function writeListingToFile(data: Listing) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function isRedisConfigured(): boolean {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return Boolean(url && token);
}

function getRedisClient(): Redis {
  if (redisClient) return redisClient;

  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    throw new Error("Missing Upstash Redis credentials");
  }

  redisClient = new Redis({
    url,
    token
  });
  return redisClient;
}

export async function readListing(): Promise<Listing> {
  if (!isRedisConfigured()) {
    return readListingFromFile();
  }

  const redis = getRedisClient();
  const fromKv = await redis.get<Listing>(KV_KEY);
  if (fromKv) return fromKv;

  // First run on KV: bootstrap from local seed file.
  const seeded = readListingFromFile();
  await redis.set(KV_KEY, seeded);
  return seeded;
}

export async function writeListing(data: Listing): Promise<void> {
  if (!isRedisConfigured()) {
    writeListingToFile(data);
    return;
  }

  const redis = getRedisClient();
  await redis.set(KV_KEY, data);
}

export async function updateListing(patch: Partial<Listing>): Promise<Listing> {
  const current = await readListing();
  const next = { ...current, ...patch };
  await writeListing(next);
  return next;
}

export async function appendInquiry(inquiry: Inquiry): Promise<Listing> {
  const listing = await readListing();
  listing.inquiries.push(inquiry);
  await writeListing(listing);
  return listing;
}

export async function updateInquiryById(
  inquiryId: string,
  patch: Partial<Inquiry>
): Promise<{ listing: Listing; found: boolean }> {
  const listing = await readListing();
  const idx = listing.inquiries.findIndex((q) => q.id === inquiryId);
  if (idx === -1) {
    return { listing, found: false };
  }

  listing.inquiries[idx] = { ...listing.inquiries[idx], ...patch };
  await writeListing(listing);
  return { listing, found: true };
}
