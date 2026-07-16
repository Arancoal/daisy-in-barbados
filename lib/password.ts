import crypto from "crypto";

// Node-only password check. Only import this from server code that runs in
// the Node.js runtime (e.g. API routes) — never from middleware.ts, which
// runs in the Edge runtime and doesn't support Node's `crypto` module.
export function checkPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD || "";
  if (!expected) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
