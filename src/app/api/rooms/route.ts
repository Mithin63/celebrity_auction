import { NextRequest, NextResponse } from "next/server";
import { createRoom, listRecentRooms } from "@/lib/db/sqlite-store";

export async function GET() {
  try {
    const rooms = listRecentRooms();
    return NextResponse.json({ rooms });
  } catch (err) {
    console.error("GET /api/rooms error:", err);
    return NextResponse.json(
      { error: "Failed to list rooms" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { room, playerId } = createRoom({
      roomName: body.roomName || "Cine Auction Arena",
      hostName: body.hostName || "Host Producer",
      teamName: body.teamName || "Royal Studio XI",
      teamLogo: body.teamLogo || "🎬",
      movieTitle: body.movieTitle || "Magnum Opus 2026",
      settings: body.settings,
      isSinglePlayerDemo: Boolean(body.isSinglePlayerDemo),
    });

    return NextResponse.json({ ok: true, room, playerId });
  } catch (err) {
    console.error("POST /api/rooms error:", err);
    return NextResponse.json(
      { error: "Failed to create auction room" },
      { status: 500 }
    );
  }
}
