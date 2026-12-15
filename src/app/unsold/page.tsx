"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, XCircle } from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { formatCr } from "@/lib/auction-utils";

export default function UnsoldCelebritiesPage() {
  const router = useRouter();
  const { room, celebrityMap, isHost, controlRoom } = useAuction();

  const unsoldList = useMemo(() => {
    if (!room) return [];
    return Object.values(room.lots)
      .filter((l) => l.status === "Unsold")
      .map((l) => celebrityMap[l.celebrityId])
      .filter(Boolean);
  }, [room, celebrityMap]);

  if (!room) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <XCircle className="h-10 w-10 text-red-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Unsold Celebrities
        </h1>
        <p className="text-sm text-zinc-400">
          Join or create an auction room to track celebrities who went unsold in
          Round 1.
        </p>
        <Link href="/create" className="gold-button inline-block rounded-xl px-5 py-2.5 text-sm">
          Create Room
        </Link>
      </div>
    );
  }

  const handleStartUnsold = async () => {
    const res = await controlRoom("unsold_round");
    if (res.ok) router.push("/arena");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-red-400 font-semibold">
            Round 2 Redemption Pool • Room {room.code}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
            Unsold Celebrities ({unsoldList.length})
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Stars who received zero bids in Round 1 can be brought back in the
            Unsold Celebrity Auction Round.
          </p>
        </div>

        {isHost && unsoldList.length > 0 && room.status !== "unsold_round" && (
          <button
            onClick={handleStartUnsold}
            className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
          >
            <RefreshCw className="h-4 w-4" /> Launch Unsold Round
          </button>
        )}
      </div>

      {unsoldList.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center text-sm text-zinc-400">
          No celebrities are currently marked Unsold in Room {room.code}.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {unsoldList.map((c) => (
            <div
              key={c.id}
              className="glass-card rounded-2xl overflow-hidden border border-red-500/30"
            >
              <CelebrityAvatar
                name={c.name}
                photoUrl={c.photoUrl}
                industry={c.industry}
                category={c.category}
                className="h-44 w-full"
                size="lg"
              />
              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-amber-400 font-semibold">
                    {c.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 font-bold uppercase text-[10px]">
                    Unsold
                  </span>
                </div>
                <div className="font-display text-lg font-bold text-white">
                  {c.name}
                </div>
                <div className="text-xs text-zinc-400">
                  {c.highestMovie} ({formatCr(c.highestCollectionCr)})
                </div>
                <div className="text-xs font-mono text-amber-300 pt-1">
                  Base Price: {formatCr(c.basePriceCr)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
