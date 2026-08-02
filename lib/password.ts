import crypto from "crypto";

// Node-only password check. Only import this from server code that runs in
// the Node.js runtime (e.g. API routes) — never from middleware.ts, which
// runs in the Edge runtime and doesn't support Node's `crypto` module.
function timingSafeEqualString(aValue: string, bValue: string): boolean {
  const a = Buffer.from(aValue);
  const b = Buffer.from(bValue);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

type ParsedHash = {
  salt: string;
  hash: string;
};

function parsePasswordHash(value: string): ParsedHash | null {
  const [salt, hash] = value.split(":");
  if (!salt || !hash) return null;
  return { salt, hash };
}

function deriveHash(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 120_000, 64, "sha512").toString("hex");
}

export function createPasswordHash(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = deriveHash(password, salt);
  return `${salt}:${hash}`;
}

export function checkPassword(
  password: string,
  options?: {
    passwordHash?: string;
  }
): boolean {
  const hashValue = options?.passwordHash?.trim();

  if (hashValue) {
    const parsed = parsePasswordHash(hashValue);
    if (!parsed) return false;
    const computed = deriveHash(password, parsed.salt);
    return timingSafeEqualString(computed, parsed.hash);
  }

  const expected = process.env.ADMIN_PASSWORD || "";
  if (!expected) return false;
  return timingSafeEqualString(password, expected);
}
