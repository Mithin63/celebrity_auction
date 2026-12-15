"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Edit3, Film, Flame, Save, Sparkles } from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { computeTeamProgress, formatCr } from "@/lib/auction-utils";
import { AUCTION_CATEGORIES } from "@/types/auction";

export default function MyTeamPage() {
  const { room, currentPlayer, celebrityMap, updateProfile } = useAuction();
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [saving, setSaving] = useState(false);

  const purchased = useMemo(() => {
    if (!room || !currentPlayer) return [];
    const list = [];
    for (const lot of Object.values(room.lots)) {
      if (lot.status === "Sold" && lot.soldToPlayerId === currentPlayer.id) {
        const celeb = celebrityMap[lot.celebrityId];
        if (celeb) {
          list.push({
            ...celeb,
            purchasePriceCr: lot.soldPriceCr ?? celeb.basePriceCr,
          });
        }
      }
    }
    return list;
  }, [room, currentPlayer, celebrityMap]);

  if (!room || !currentPlayer) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Film className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          My Dream Movie Team
        </h1>
        <p className="text-sm text-zinc-400">
          Join or create an auction room to draft your Dream Cinema Team and
          customize your movie title.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/create" className="gold-button rounded-xl px-5 py-2.5 text-sm">
            Create Room
          </Link>
          <Link
            href="/join"
            className="rounded-xl border border-amber-400/40 px-5 py-2.5 text-sm text-amber-200"
          >
            Join Room
          </Link>
        </div>
      </div>
    );
  }

  const progress = computeTeamProgress(purchased, room.settings.teamRequirements);
  const combinedCollection = purchased.reduce(
    (s, c) => s + c.highestCollectionCr,
    0
  );
  const budgetUsedPct = Math.min(
    100,
    Math.round(
      (currentPlayer.spentCr / Math.max(1, currentPlayer.startingBudgetCr)) *
        100
    )
  );

  const saveMovieTitle = async () => {
    if (!titleInput.trim()) return;
    setSaving(true);
    await updateProfile({ movieTitle: titleInput.trim() });
    setSaving(false);
    setEditingTitle(false);
  };

  return (
    <div className="space-y-6">
      {/* Movie Poster Header */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
            {currentPlayer.teamName} • {currentPlayer.name}
          </div>

          {editingTitle ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Enter your Dream Movie title"
                className="rounded-xl bg-black/60 border border-amber-400/50 px-3.5 py-2 text-lg font-display text-white focus:outline-none"
              />
              <button
                onClick={saveMovieTitle}
                disabled={saving}
                className="gold-button rounded-xl px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Save className="h-3.5 w-3.5" /> Save Title
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text">
                {currentPlayer.movieTitle}
              </h1>
              <button
                onClick={() => {
                  setTitleInput(currentPlayer.movieTitle);
                  setEditingTitle(true);
                }}
                className="p-2 rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                title="Customize Dream Movie Title"
              >
                <Edit3 className="h-4 w-4" />
              </button>
            </div>
          )}

          <p className="text-xs text-zinc-400">
            Team Completion:{" "}
            <strong className="text-amber-300">
              {progress.filledRequiredSlots} / {progress.requiredSlots} required
              slots ({progress.completionPercent}%)
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:min-w-[380px]">
          <div className="rounded-2xl bg-black/50 border border-white/10 p-3.5">
            <div className="text-[11px] text-zinc-400">Remaining Purse</div>
            <div className="font-mono text-lg font-bold text-emerald-300 mt-0.5">
              {formatCr(currentPlayer.remainingBudgetCr)}
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${100 - budgetUsedPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-black/50 border border-white/10 p-3.5">
            <div className="text-[11px] text-zinc-400">Auction Spent</div>
            <div className="font-mono text-lg font-bold text-amber-300 mt-0.5">
              {formatCr(currentPlayer.spentCr)}
            </div>
            <div className="text-[10px] text-zinc-500 mt-1">
              {purchased.length} drafted
            </div>
          </div>

          <div className="rounded-2xl bg-black/50 border border-white/10 p-3.5">
            <div className="text-[11px] text-zinc-400">Combined Box Office</div>
            <div className="font-mono text-lg font-bold text-white mt-0.5">
              {formatCr(combinedCollection)}
            </div>
            <div className="text-[10px] text-zinc-500 mt-1">
              ROI:{" "}
              {currentPlayer.spentCr > 0
                ? (combinedCollection / currentPlayer.spentCr).toFixed(1)
                : "0"}
              x
            </div>
          </div>
        </div>
      </div>

      {/* Category Slot Checklist */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-amber-200">
            Dream Movie Crew Checklist
          </h2>
          {progress.isTeamComplete && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" /> Complete Movie Team!
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {AUCTION_CATEGORIES.map((cat) => {
            const req = room.settings.teamRequirements[cat] ?? 0;
            const have = progress.countsByCategory[cat] || 0;
            const done = have >= req;
            return (
              <div
                key={cat}
                className={`rounded-2xl border p-3.5 ${
                  req === 0
                    ? "border-white/5 bg-black/25 opacity-70"
                    : done
                    ? "border-emerald-400/40 bg-emerald-500/10"
                    : "border-amber-400/25 bg-black/45"
                }`}
              >
                <div className="text-xs text-zinc-300 font-medium leading-snug">
                  {cat}
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span
                    className={`font-mono text-sm font-bold ${
                      done ? "text-emerald-300" : "text-amber-300"
                    }`}
                  >
                    {have} / {req}
                  </span>
                  {req > 0 && done && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Drafted Lineup Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">
            Your Drafted Cinema Lineup ({purchased.length})
          </h2>
          <Link
            href="/arena"
            className="text-xs font-semibold text-amber-300 hover:underline flex items-center gap-1"
          >
            <Flame className="h-3.5 w-3.5" /> Back to Live Arena
          </Link>
        </div>

        {purchased.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center space-y-3">
            <Sparkles className="h-8 w-8 text-amber-400 mx-auto" />
            <div className="font-semibold text-white">
              No celebrities purchased yet
            </div>
            <p className="text-xs text-zinc-400">
              Win bids in the Live Auction Arena to assemble your Dream Cinema
              Team!
            </p>
            <Link
              href="/arena"
              className="gold-button inline-block rounded-xl px-5 py-2.5 text-xs"
            >
              Enter Live Arena
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {purchased.map((c) => (
              <div
                key={c.id}
                className="glass-card rounded-2xl overflow-hidden border border-amber-400/30"
              >
                <CelebrityAvatar
                  name={c.name}
                  photoUrl={c.photoUrl}
                  industry={c.industry}
                  category={c.category}
                  className="h-48 w-full"
                  size="lg"
                />
                <div className="p-4 space-y-2">
                  <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                    {c.category}
                  </div>
                  <div className="font-display text-lg font-bold text-white">
                    {c.name}
                  </div>
                  <div className="text-xs text-zinc-400">
                    {c.highestMovie} ({c.movieYear})
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-zinc-400">Bought For</div>
                      <div className="font-mono font-bold text-amber-300">
                        {formatCr(c.purchasePriceCr)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-zinc-400">Box Office</div>
                      <div className="font-mono font-bold text-emerald-300">
                        {formatCr(c.highestCollectionCr)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
