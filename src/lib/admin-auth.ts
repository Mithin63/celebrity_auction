import crypto from "node:crypto";
import { NextRequest } from "next/server";

const ADMIN_PASSCODE = process.env.ADMIN_ACCESS_KEY || "CINEADMIN2026";
const SECRET =
  process.env.ADMIN_SESSION_SECRET || "cine-auction-admin-secret-2026";

export const ADMIN_COOKIE_NAME = "cine_admin_session";

function signToken(payload: string): string {
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function createAdminSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", issuedAt: Date.now() })
  ).toString("base64url");
  return signToken(payload);
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("hex");
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

export function verifyAdminPasscode(passcode: string): boolean {
  return passcode.trim() === ADMIN_PASSCODE;
}

export function isAdminAuthorized(req: NextRequest): boolean {
  const headerKey = req.headers.get("x-admin-key");
  if (headerKey && verifyAdminPasscode(headerKey)) return true;

  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(cookieVal);
}
