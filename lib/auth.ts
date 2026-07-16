// Edge-runtime-safe session token helpers (used by middleware.ts), built on
// the standard Web Crypto API instead of Node's `crypto` module.

const COOKIE_NAME = "admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export type SessionInfo = {
  valid: boolean;
  email?: string;
};

function getSecret() {
  return process.env.SESSION_SECRET || "insecure-dev-secret-change-me";
}

async function hmacHex(value: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(value));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const padded = value + "===".slice((value.length + 3) % 4);
  const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function createSessionToken(email: string): Promise<string> {
  const expires = Date.now() + SESSION_TTL_MS;
  const emailEncoded = toBase64Url(email.trim().toLowerCase());
  const payload = `ok.${expires}.${emailEncoded}`;
  const sig = await hmacHex(payload);
  return `${payload}.${sig}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionInfo> {
  if (!token) return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 4) return { valid: false };
  const [tag, expiresStr, emailEncoded, sig] = parts;
  const payload = `${tag}.${expiresStr}.${emailEncoded}`;
  const expected = await hmacHex(payload);
  if (sig !== expected) return { valid: false };
  const expires = Number(expiresStr);
  if (Number.isNaN(expires) || Date.now() > expires) return { valid: false };
  if (tag !== "ok") return { valid: false };

  try {
    const email = fromBase64Url(emailEncoded);
    return { valid: true, email };
  } catch {
    return { valid: false };
  }
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
