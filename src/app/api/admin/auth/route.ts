import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminAuthorized,
  verifyAdminPasscode,
} from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  return NextResponse.json({
    authorized: isAdminAuthorized(req),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const passcode = String(body.passcode || "");
    if (!verifyAdminPasscode(passcode)) {
      return NextResponse.json(
        { error: "Invalid admin passcode." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken();
    const res = NextResponse.json({ ok: true, authorized: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to authenticate" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authorized: false });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
