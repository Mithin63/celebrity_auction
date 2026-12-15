import { NextRequest } from "next/server";
import {
  finalizeCurrentLot,
  getCelebrityMap,
  getRoom,
} from "@/lib/db/sqlite-store";
import { subscribeToRoom } from "@/lib/db/realtime";
import { maybeExecuteAiBid } from "@/lib/ai-engine";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> }
) {
  const { code } = await ctx.params;
  const upperCode = code.toUpperCase();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const send = (roomState: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(roomState)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const initial = getRoom(upperCode);
      if (initial) {
        send({ type: "room_state", room: initial, serverTime: Date.now() });
      } else {
        send({ type: "error", error: "Room not found" });
      }

      const unsubscribe = subscribeToRoom(upperCode, (updatedRoom) => {
        send({ type: "room_state", room: updatedRoom, serverTime: Date.now() });
      });

      const tickInterval = setInterval(() => {
        if (closed) return;
        const current = getRoom(upperCode);
        if (!current) return;

        if (
          (current.status === "live" || current.status === "unsold_round") &&
          current.currentLot?.timerEndsAt
        ) {
          if (Date.now() >= current.currentLot.timerEndsAt) {
            finalizeCurrentLot({
              code: current.code,
              celebrityId: current.currentLot.celebrityId,
            });
          } else if (current.isSinglePlayerDemo) {
            maybeExecuteAiBid(current, getCelebrityMap());
          }
        }
      }, 950);

      const keepAliveInterval = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: keepalive ${Date.now()}\n\n`));
        } catch {
          closed = true;
        }
      }, 10000);

      req.signal.addEventListener("abort", () => {
        closed = true;
        unsubscribe();
        clearInterval(tickInterval);
        clearInterval(keepAliveInterval);
        try {
          controller.close();
        } catch {
          // ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
