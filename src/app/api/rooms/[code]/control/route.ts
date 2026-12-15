import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import {
  completeAuction,
  finalizeCurrentLot,
  getRoom,
  pauseAuction,
  restartAuction,
  resumeAuction,
  startAuction,
  startUnsoldRound,
} from "@/lib/db/sqlite-store";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await ctx.params;
    const body = await req.json();
    const action = String(body.action || "");
    let playerId = String(body.playerId || "");

    // Allow authenticated Admin operations even if not acting from host browser session
    if (!playerId && isAdminAuthorized(req)) {
      const r = getRoom(code);
      if (r) playerId = r.hostPlayerId;
    }

    let res;
    switch (action) {
      case "start":
        res = startAuction(code, playerId);
        break;
      case "pause":
        res = pauseAuction(code, playerId);
        break;
      case "resume":
        res = resumeAuction(code, playerId);
        break;
      case "skip":
        res = finalizeCurrentLot({
          code,
          celebrityId: body.celebrityId,
          actorPlayerId: playerId,
          forceSkip: true,
        });
        break;
      case "close_lot":
        res = finalizeCurrentLot({
          code,
          celebrityId: body.celebrityId,
          actorPlayerId: playerId,
          forceClose: true,
        });
        break;
      case "expire":
        res = finalizeCurrentLot({
          code,
          celebrityId: body.celebrityId,
          actorPlayerId: playerId,
        });
        break;
      case "unsold_round":
        res = startUnsoldRound(code, playerId);
        break;
      case "complete":
        res = completeAuction(code, playerId);
        break;
      case "restart":
        res = restartAuction(code, playerId);
        break;
      default:
        return NextResponse.json(
          { error: `Unknown control action: ${action}` },
          { status: 400 }
        );
    }

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, room: res.room });
  } catch (err) {
    console.error("POST /api/rooms/[code]/control error:", err);
    return NextResponse.json(
      { error: "Control action failed" },
      { status: 500 }
    );
  }
}
