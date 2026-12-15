import { NextRequest, NextResponse } from "next/server";
import {
  finalizeCurrentLot,
  getCelebrityMap,
  getRoom,
  removePlayer,
  updatePlayer,
  updateRoomSettings,
} from "@/lib/db/sqlite-store";
import { maybeExecuteAiBid } from "@/lib/ai-engine";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await ctx.params;
    let room = getRoom(code);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Auto-finalize if timer expired on active lot
    if (
      (room.status === "live" || room.status === "unsold_round") &&
      room.currentLot?.timerEndsAt &&
      Date.now() >= room.currentLot.timerEndsAt
    ) {
      const fin = finalizeCurrentLot({
        code: room.code,
        celebrityId: room.currentLot.celebrityId,
      });
      if (fin.ok) room = fin.room;
    } else if (room.isSinglePlayerDemo) {
      room = maybeExecuteAiBid(room, getCelebrityMap());
    }

    return NextResponse.json({ room });
  } catch (err) {
    console.error("GET /api/rooms/[code] error:", err);
    return NextResponse.json(
      { error: "Failed to fetch room" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await ctx.params;
    const body = await req.json();

    if (body.action === "update_settings") {
      const res = updateRoomSettings(code, body.playerId, body.settings || {});
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      return NextResponse.json({ ok: true, room: res.room });
    }

    if (body.action === "remove_player") {
      const res = removePlayer(code, body.playerId, body.targetPlayerId);
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      return NextResponse.json({ ok: true, room: res.room });
    }

    const res = updatePlayer(code, body.playerId, {
      isReady: body.isReady,
      name: body.name,
      teamName: body.teamName,
      teamLogo: body.teamLogo,
      movieTitle: body.movieTitle,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, room: res.room });
  } catch (err) {
    console.error("PATCH /api/rooms/[code] error:", err);
    return NextResponse.json(
      { error: "Failed to update room" },
      { status: 500 }
    );
  }
}
