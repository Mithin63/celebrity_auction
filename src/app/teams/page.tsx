"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Crown, Users } from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { computeLeaderboard, formatCr } from "@/lib/auction-utils";

export default function AllTeamsPage() {
  const { room, celebrityMap } = useAuction();

  const entries = useMemo(() => {
    if (!room) return [];
    return computeLeaderboard(room, celebrityMap);
  }, [room, celebrityMap]);

  if (!room) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Users className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          All Player Teams
        </h1>
        <p className="text-sm text-zinc-400">
          Join or create an auction room to view all rival studio squads and
          their budgets.
        </p>
        <Link href="/create" className="gold-button inline-block rounded-xl px-5 py-2.5 text-sm">
          Create Room
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
          Room {room.code} Franchise Lineups
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
          All Player Teams ({entries.length})
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Inspect every studio&apos;s drafted celebrities, remaining purse, and
          Dream Movie progress.
        </p>
      </div>

      <div className="space-y-5">
        {entries.map((entry) => (
          <div
            key={entry.player.id}
            className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-2xl overflow-hidden">
                  {entry.player.teamLogo.startsWith("data:") ? (
                    <img
                      src={entry.player.teamLogo}
                      alt={entry.player.teamName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    entry.player.teamLogo
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-bold text-white">
                      {entry.player.teamName}
                    </h2>
                    {entry.player.isHost && (
                      <Crown className="h-4 w-4 text-amber-400" />
                    )}
                    {entry.player.isAi && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold">
                        AI
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-zinc-400">
                    Producer: <span className="text-zinc-200">{entry.player.name}</span>{" "}
                    • Dream Movie:{" "}
                    <span className="text-amber-300 font-semibold">
                      {entry.player.movieTitle}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                <div className="rounded-xl bg-black/45 px-3 py-2 border border-white/10">
                  <div className="text-zinc-400">Spent</div>
                  <div className="font-mono font-bold text-amber-300">
                    {formatCr(entry.totalSpentCr)}
                  </div>
                </div>
                <div className="rounded-xl bg-black/45 px-3 py-2 border border-white/10">
                  <div className="text-zinc-400">Remaining</div>
                  <div className="font-mono font-bold text-emerald-300">
                    {formatCr(entry.remainingBudgetCr)}
                  </div>
                </div>
                <div className="rounded-xl bg-black/45 px-3 py-2 border border-white/10">
                  <div className="text-zinc-400">Combined Gross</div>
                  <div className="font-mono font-bold text-white">
                    {formatCr(entry.combinedCollectionCr)}
                  </div>
                </div>
                <div className="rounded-xl bg-black/45 px-3 py-2 border border-white/10">
                  <div className="text-zinc-400">Crew Slots</div>
                  <div className="font-mono font-bold text-amber-200">
                    {entry.filledRequiredSlots}/{entry.requiredSlots} (
                    {entry.completionPercent}%)
                  </div>
                </div>
              </div>
            </div>

            {entry.purchasedCelebrities.length === 0 ? (
              <p className="text-xs text-zinc-500 italic">
                No celebrities signed yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {entry.purchasedCelebrities.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl overflow-hidden border border-white/10 bg-black/45"
                  >
                    <CelebrityAvatar
                      name={c.name}
                      photoUrl={c.photoUrl}
                      industry={c.industry}
                      category={c.category}
                      className="h-28 w-full"
                      size="sm"
                    />
                    <div className="p-2.5">
                      <div className="text-[10px] text-amber-400 truncate">
                        {c.category}
                      </div>
                      <div className="font-bold text-xs text-white truncate">
                        {c.name}
                      </div>
                      <div className="flex items-center justify-between text-[10px] mt-1 font-mono">
                        <span className="text-amber-300">
                          {formatCr(c.purchasePriceCr)}
                        </span>
                        <span className="text-emerald-300">
                          {formatCr(c.highestCollectionCr)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
