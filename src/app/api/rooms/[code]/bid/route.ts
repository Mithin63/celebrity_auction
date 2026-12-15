import { NextRequest, NextResponse } from "next/server";
import { placeBid } from "@/lib/db/sqlite-store";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await ctx.params;
    const body = await req.json();

    const playerId = String(body.playerId || "");
    const celebrityId = String(body.celebrityId || "");
    const bidAmountCr = Number(body.bidAmountCr);

    if (!playerId || !celebrityId || !Number.isFinite(bidAmountCr)) {
      return NextResponse.json(
        { error: "Missing playerId, celebrityId, or valid bidAmountCr." },
        { status: 400 }
      );
    }

    const res = placeBid({
      code,
      playerId,
      celebrityId,
      bidAmountCr,
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, room: res.room });
  } catch (err) {
    console.error("POST /api/rooms/[code]/bid error:", err);
    return NextResponse.json(
      { error: "Failed to process bid" },
      { status: 500 }
    );
  }
}
