import { EventEmitter } from "node:events";
import { AuctionRoomState } from "@/types/auction";

declare global {
  var __cineAuctionEmitter: EventEmitter | undefined;
}

function getEmitter(): EventEmitter {
  if (!globalThis.__cineAuctionEmitter) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalThis.__cineAuctionEmitter = emitter;
  }
  return globalThis.__cineAuctionEmitter;
}

export function publishRoomUpdate(room: AuctionRoomState) {
  const emitter = getEmitter();
  emitter.emit(`room:${room.code}`, room);
}

export function subscribeToRoom(
  roomCode: string,
  listener: (room: AuctionRoomState) => void
): () => void {
  const emitter = getEmitter();
  const channel = `room:${roomCode.toUpperCase()}`;
  emitter.on(channel, listener);
  return () => {
    emitter.off(channel, listener);
  };
}
