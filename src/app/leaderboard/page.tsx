"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Trophy } from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { computeLeaderboard, formatCr } from "@/lib/auction-utils";
import { WINNING_MODES, WinningMode } from "@/types/auction";

export default function LeaderboardPage() {
  const { room, celebrityMap } = useAuction();
  const [previewMode, setPreviewMode] = useState<WinningMode | null>(null);

  const activeMode =
    previewMode ?? room?.settings.winningMode ?? "Highest Combined Collection";

  const entries = useMemo(() => {
    if (!room) return [];
    return computeLeaderboard(room, celebrityMap, activeMode);
  }, [room, celebrityMap, activeMode]);

  if (!room) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Trophy className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Live Leaderboard
        </h1>
        <p className="text-sm text-zinc-400">
          Create or join an auction room to track real-time rankings and ROI
          scores.
        </p>
        <Link href="/create" className="gold-button inline-block rounded-xl px-5 py-2.5 text-sm">
          Create Room
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
            Real-Time Standings • Room {room.code}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
            Live Leaderboard
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Active Room Winning Mode:{" "}
            <strong className="text-amber-300">{room.settings.winningMode}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {WINNING_MODES.map((m) => (
            <button
              key={m}
              onClick={() => setPreviewMode(m)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
                activeMode === m
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-zinc-700 bg-black/40 text-zinc-400 hover:text-white"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-200">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Game Scoring Notice:</strong> Combined historical movie
          collections and ROI Scores (Combined Highest Movie Collections ÷ Total
          Auction Spending) are fictional game scores and not predicted future
          box office revenue.
        </span>
      </div>

      {/* Leaderboard Table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/60 text-xs uppercase tracking-wider text-amber-300 border-b border-white/10">
              <tr>
                <th className="px-4 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Studio / Player</th>
                <th className="px-4 py-3.5">Stars</th>
                <th className="px-4 py-3.5">Spent</th>
                <th className="px-4 py-3.5">Remaining</th>
                <th className="px-4 py-3.5">Combined Collection</th>
                <th className="px-4 py-3.5">ROI Score</th>
                <th className="px-4 py-3.5">Team Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {entries.map((e) => (
                <tr
                  key={e.player.id}
                  className={
                    e.rank === 1
                      ? "bg-amber-500/10"
                      : "hover:bg-white/5 transition"
                  }
                >
                  <td className="px-4 py-4 font-display font-bold text-lg">
                    {e.rank === 1
                      ? "🥇"
                      : e.rank === 2
                      ? "🥈"
                      : e.rank === 3
                      ? "🥉"
                      : `#${e.rank}`}
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-bold text-white">
                      {e.player.teamName}
                    </div>
                    <div className="text-xs text-zinc-400">
                      {e.player.name} •{" "}
                      <span className="text-amber-300">
                        {e.player.movieTitle}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-mono text-zinc-200">
                    {e.celebrityCount}
                  </td>
                  <td className="px-4 py-4 font-mono text-amber-300">
                    {formatCr(e.totalSpentCr)}
                  </td>
                  <td className="px-4 py-4 font-mono text-emerald-300">
                    {formatCr(e.remainingBudgetCr)}
                  </td>
                  <td className="px-4 py-4 font-mono font-bold text-white">
                    {formatCr(e.combinedCollectionCr)}
                  </td>
                  <td className="px-4 py-4 font-mono font-bold text-amber-200">
                    {e.roiScore.toFixed(2)}x
                  </td>
                  <td className="px-4 py-4">
                    {e.isTeamComplete ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-400 font-mono">
                        {e.filledRequiredSlots}/{e.requiredSlots} (
                        {e.completionPercent}%)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
