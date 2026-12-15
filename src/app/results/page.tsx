"use client";

import React, { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Award, Crown, Download, RotateCcw, Trophy } from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { computeLeaderboard, formatCr } from "@/lib/auction-utils";

export default function FinalResultsPage() {
  const router = useRouter();
  const { room, celebrityMap, isHost, controlRoom } = useAuction();

  const entries = useMemo(() => {
    if (!room) return [];
    return computeLeaderboard(room, celebrityMap);
  }, [room, celebrityMap]);

  const winner = entries[0] ?? null;

  useEffect(() => {
    if (winner && entries.length > 0) {
      confetti({
        particleCount: 110,
        spread: 85,
        origin: { y: 0.45 },
        colors: ["#f5c451", "#fbbf24", "#dc2626", "#10b981", "#ffffff"],
      });
    }
  }, [winner?.player.id]);

  if (!room) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Award className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Final Auction Results
        </h1>
        <p className="text-sm text-zinc-400">
          Complete an auction room to unveil the Champion Studio and export
          detailed team results.
        </p>
        <Link href="/create" className="gold-button inline-block rounded-xl px-5 py-2.5 text-sm">
          Create Auction Room
        </Link>
      </div>
    );
  }

  const exportJson = () => {
    const payload = {
      roomCode: room.code,
      roomName: room.name,
      winningMode: room.settings.winningMode,
      exportedAt: new Date().toISOString(),
      standings: entries.map((e) => ({
        rank: e.rank,
        teamName: e.player.teamName,
        playerName: e.player.name,
        movieTitle: e.player.movieTitle,
        totalSpentCr: e.totalSpentCr,
        remainingBudgetCr: e.remainingBudgetCr,
        combinedCollectionCr: e.combinedCollectionCr,
        roiScore: e.roiScore,
        isTeamComplete: e.isTeamComplete,
        squad: e.purchasedCelebrities.map((c) => ({
          name: c.name,
          category: c.category,
          industry: c.industry,
          purchasePriceCr: c.purchasePriceCr,
          highestMovie: c.highestMovie,
          highestCollectionCr: c.highestCollectionCr,
        })),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cine-auction-results-${room.code}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const header =
      "Rank,Team Name,Player Name,Movie Title,Stars,Total Spent (Cr),Remaining (Cr),Combined Collection (Cr),ROI Score,Team Complete\n";
    const rows = entries
      .map(
        (e) =>
          `${e.rank},"${e.player.teamName}","${e.player.name}","${e.player.movieTitle}",${e.celebrityCount},${e.totalSpentCr},${e.remainingBudgetCr},${e.combinedCollectionCr},${e.roiScore},${e.isTeamComplete}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cine-auction-standings-${room.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Winner Trophy Banner */}
      {winner && (
        <motion.section
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative overflow-hidden rounded-3xl border border-amber-400/50 glass-card p-6 sm:p-10 text-center space-y-5"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(245,196,81,0.22),transparent_65%)] pointer-events-none" />

          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 2.6 }}
            className="mx-auto h-20 w-20 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 flex items-center justify-center shadow-2xl shadow-amber-500/40 relative z-10"
          >
            <Trophy className="h-10 w-10 text-zinc-950" />
          </motion.div>

          <div className="relative z-10 space-y-2">
            <div className="text-xs uppercase tracking-[0.25em] text-amber-300 font-bold">
              Champion Studio • {room.settings.winningMode}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold gold-gradient-text">
              {winner.player.teamName}
            </h1>
            <p className="text-sm text-zinc-300">
              Led by <strong>{winner.player.name}</strong> • Dream Movie:{" "}
              <strong className="text-amber-200">
                &ldquo;{winner.player.movieTitle}&rdquo;
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto relative z-10 pt-2">
            <div className="rounded-2xl bg-black/55 border border-amber-400/30 p-3.5">
              <div className="text-[11px] text-zinc-400">Combined Box Office</div>
              <div className="font-mono text-xl font-extrabold text-emerald-300">
                {formatCr(winner.combinedCollectionCr)}
              </div>
            </div>
            <div className="rounded-2xl bg-black/55 border border-amber-400/30 p-3.5">
              <div className="text-[11px] text-zinc-400">ROI Score</div>
              <div className="font-mono text-xl font-extrabold text-amber-300">
                {winner.roiScore.toFixed(2)}x
              </div>
            </div>
            <div className="rounded-2xl bg-black/55 border border-amber-400/30 p-3.5">
              <div className="text-[11px] text-zinc-400">Total Spent</div>
              <div className="font-mono text-xl font-extrabold text-white">
                {formatCr(winner.totalSpentCr)}
              </div>
            </div>
            <div className="rounded-2xl bg-black/55 border border-amber-400/30 p-3.5">
              <div className="text-[11px] text-zinc-400">Purse Left</div>
              <div className="font-mono text-xl font-extrabold text-zinc-200">
                {formatCr(winner.remainingBudgetCr)}
              </div>
            </div>
          </div>

          {/* Winner's Dream Movie Lineup */}
          {winner.purchasedCelebrities.length > 0 && (
            <div className="pt-4 relative z-10">
              <div className="text-xs uppercase tracking-wider text-zinc-400 mb-3 font-semibold">
                Winning Dream Cinema Cast &amp; Crew
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                {winner.purchasedCelebrities.map((c) => (
                  <div
                    key={c.id}
                    className="w-32 rounded-2xl overflow-hidden border border-amber-400/30 bg-black/60 text-left"
                  >
                    <CelebrityAvatar
                      name={c.name}
                      photoUrl={c.photoUrl}
                      industry={c.industry}
                      category={c.category}
                      className="h-28 w-full"
                      size="sm"
                    />
                    <div className="p-2">
                      <div className="text-[9px] text-amber-400 truncate">
                        {c.category}
                      </div>
                      <div className="text-xs font-bold text-white truncate">
                        {c.name}
                      </div>
                      <div className="text-[10px] font-mono text-emerald-300">
                        {formatCr(c.purchasePriceCr)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.section>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportJson}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            <Download className="h-4 w-4" /> Export JSON Results
          </button>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            <Download className="h-4 w-4" /> Export CSV Standings
          </button>
        </div>

        {isHost && (
          <button
            onClick={async () => {
              const res = await controlRoom("restart");
              if (res.ok) router.push("/lobby");
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-600/20 px-4 py-2.5 text-xs font-semibold text-red-200 hover:bg-red-600/30"
          >
            <RotateCcw className="h-4 w-4" /> Reset &amp; Play Again
          </button>
        )}
      </div>

      {/* Full Final Standings */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-amber-200 flex items-center gap-2">
          <Crown className="h-5 w-5 text-amber-400" /> Final Studio Standings
        </h2>

        <div className="space-y-3">
          {entries.map((e) => (
            <div
              key={e.player.id}
              className="rounded-2xl border border-white/10 bg-black/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="font-display text-2xl font-bold w-10 text-center">
                  {e.rank === 1
                    ? "🥇"
                    : e.rank === 2
                    ? "🥈"
                    : e.rank === 3
                    ? "🥉"
                    : `#${e.rank}`}
                </span>
                <div>
                  <div className="font-bold text-white">{e.player.teamName}</div>
                  <div className="text-xs text-zinc-400">
                    {e.player.name} • {e.player.movieTitle} ({e.celebrityCount}{" "}
                    celebrities)
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-mono">
                <div>
                  <span className="text-zinc-400 block font-sans">Combined</span>
                  <span className="text-emerald-300 font-bold">
                    {formatCr(e.combinedCollectionCr)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block font-sans">Spent</span>
                  <span className="text-amber-300 font-bold">
                    {formatCr(e.totalSpentCr)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block font-sans">ROI</span>
                  <span className="text-white font-bold">
                    {e.roiScore.toFixed(2)}x
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block font-sans">Completion</span>
                  <span className="text-amber-200 font-bold">
                    {e.completionPercent}%
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-zinc-500 pt-2">
          Disclaimer: Combined historical movie collections and ROI scores are
          fictional game scores used for this fantasy auction and do not
          represent predicted future box office revenue.
        </p>
      </div>
    </div>
  );
}
