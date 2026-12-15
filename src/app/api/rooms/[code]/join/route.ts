import { NextRequest, NextResponse } from "next/server";
import { joinRoom } from "@/lib/db/sqlite-store";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await ctx.params;
    const body = await req.json();

    const res = joinRoom({
      code,
      playerName: body.playerName || "Producer",
      teamName: body.teamName || "Cinema Titans",
      teamLogo: body.teamLogo || "⭐",
      movieTitle: body.movieTitle,
      isSpectator: Boolean(body.isSpectator),
      existingPlayerId: body.existingPlayerId,
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      room: res.room,
      playerId: res.playerId,
    });
  } catch (err) {
    console.error("POST /api/rooms/[code]/join error:", err);
    return NextResponse.json(
      { error: "Failed to join room" },
      { status: 500 }
    );
  }
}
