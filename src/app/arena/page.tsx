"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flame,
  Pause,
  Play,
  RefreshCw,
  SkipForward,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { formatCr } from "@/lib/auction-utils";

export default function LiveArenaPage() {
  const {
    room,
    celebrityMap,
    currentPlayer,
    isHost,
    placeBid,
    controlRoom,
  } = useAuction();

  const [nowMs, setNowMs] = useState(0);
  const [bidErrorState, setBidErrorState] = useState<{
    lotId: string;
    msg: string;
  } | null>(null);
  const [bidding, setBidding] = useState(false);
  const [controlling, setControlling] = useState(false);
  const [dismissedResultTs, setDismissedResultTs] = useState(0);

  const lastLotIdRef = useRef<string>("");
  const lastBidCountRef = useRef<number>(0);
  const lastResultTsRef = useRef<number>(0);
  const lastTickSecRef = useRef<number>(-1);
  const expireFiredForLotRef = useRef<string>("");

  // Smooth 100ms countdown clock
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(id);
  }, []);

  const currentLot = room?.currentLot ?? null;
  const currentCeleb = currentLot
    ? celebrityMap[currentLot.celebrityId]
    : null;

  const currentLotId = currentLot?.celebrityId ?? "";
  const currentBidCount = currentLot?.bidCount ?? 0;
  const lastResult = currentLot?.lastResult ?? null;
  const lastResultTs = lastResult?.timestamp ?? 0;

  const bidError =
    bidErrorState && bidErrorState.lotId === currentLotId
      ? bidErrorState.msg
      : null;

  const stampResult =
    lastResult &&
    lastResultTs > 0 &&
    dismissedResultTs !== lastResultTs &&
    nowMs > 0 &&
    nowMs - lastResultTs < 2300
      ? lastResult
      : null;

  // Audio feedback on new bids (reset cleanly on new lot)
  useEffect(() => {
    if (!currentLotId) {
      lastLotIdRef.current = "";
      lastBidCountRef.current = 0;
      return;
    }

    if (lastLotIdRef.current !== currentLotId) {
      lastLotIdRef.current = currentLotId;
      lastBidCountRef.current = currentBidCount;
      return;
    }

    if (currentBidCount > lastBidCountRef.current) {
      import("@/lib/audio").then(({ audioEngine }) => audioEngine.playBid());
      lastBidCountRef.current = currentBidCount;
    }
  }, [currentLotId, currentBidCount]);

  // Trigger SOLD / UNSOLD audio & confetti once per unique result timestamp
  useEffect(() => {
    if (!lastResult || !lastResultTs) return;
    if (lastResultTs === lastResultTsRef.current) return;
    lastResultTsRef.current = lastResultTs;

    if (Date.now() - lastResultTs > 7000) return;

    if (lastResult.outcome === "SOLD") {
      import("@/lib/audio").then(({ audioEngine }) => audioEngine.playSold());
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.55 },
        colors: ["#f5c451", "#dc2626", "#10b981", "#ffffff"],
      });
    } else {
      import("@/lib/audio").then(({ audioEngine }) => audioEngine.playUnsold());
    }
  }, [lastResult, lastResultTs]);

  // Countdown calculation & auto-finalize when timer expires
  const remainingSec = useMemo(() => {
    if (!currentLot) return 0;
    if (room?.status === "paused" && currentLot.pausedRemainingMs != null) {
      return Math.ceil(currentLot.pausedRemainingMs / 1000);
    }
    if (!currentLot.timerEndsAt) return 0;
    const effectiveNow =
      nowMs || currentLot.timerEndsAt - (room?.settings.countdownSeconds || 15) * 1000;
    const diff = currentLot.timerEndsAt - effectiveNow;
    return Math.max(0, Math.ceil(diff / 1000));
  }, [currentLot, room?.status, room?.settings.countdownSeconds, nowMs]);

  useEffect(() => {
    if (!room || !currentLot || !currentLot.timerEndsAt) return;
    if (room.status !== "live" && room.status !== "unsold_round") return;

    if (remainingSec > 5) {
      lastTickSecRef.current = -1;
    } else if (
      remainingSec > 0 &&
      remainingSec <= 5 &&
      remainingSec !== lastTickSecRef.current
    ) {
      lastTickSecRef.current = remainingSec;
      import("@/lib/audio").then(({ audioEngine }) =>
        audioEngine.playTick(remainingSec <= 3)
      );
    }

    const lotKey = `${currentLot.celebrityId}:${currentLot.round}:${currentLot.bidCount}`;
    if (
      nowMs > 0 &&
      nowMs >= currentLot.timerEndsAt &&
      expireFiredForLotRef.current !== lotKey
    ) {
      expireFiredForLotRef.current = lotKey;
      controlRoom("expire", { celebrityId: currentLot.celebrityId });
    }
  }, [room, currentLot, remainingSec, nowMs, controlRoom]);

  if (!room) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Flame className="h-12 w-12 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Live Auction Arena
        </h1>
        <p className="text-sm text-zinc-400">
          Create an auction room, launch a Single-Player AI Demo, or join with a
          room code to enter the live bidding stage.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/create" className="gold-button rounded-xl px-5 py-2.5 text-sm">
            Create Room / AI Demo
          </Link>
          <Link
            href="/join"
            className="rounded-xl border border-amber-400/40 px-5 py-2.5 text-sm text-amber-200"
          >
            Join via Code
          </Link>
        </div>
      </div>
    );
  }

  if (room.status === "lobby") {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Crown className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Auction Hasn&apos;t Started Yet
        </h1>
        <p className="text-sm text-zinc-400">
          Room <strong>{room.code}</strong> is currently in the Lobby waiting for
          the Host to begin.
        </p>
        <Link href="/lobby" className="gold-button inline-block rounded-xl px-6 py-3 text-sm">
          Go to Multiplayer Lobby
        </Link>
      </div>
    );
  }

  if (room.status === "completed") {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Trophy className="h-12 w-12 text-amber-400 mx-auto" />
        <h1 className="font-display text-3xl font-bold gold-gradient-text">
          Auction Concluded!
        </h1>
        <p className="text-sm text-zinc-300">
          All lots have been closed. Head to the Final Results ceremony to
          crown the winning studio!
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/results" className="gold-button rounded-xl px-6 py-3 text-sm">
            View Final Results &amp; Winner
          </Link>
          <Link
            href="/leaderboard"
            className="rounded-xl border border-amber-400/40 px-5 py-3 text-sm text-amber-200"
          >
            Leaderboard
          </Link>
        </div>
      </div>
    );
  }

  const maxTimer = room.settings.countdownSeconds || 15;
  const timerPct = Math.min(100, Math.round((remainingSec / maxTimer) * 100));
  const isPaused = room.status === "paused";
  const unsoldCount = Object.values(room.lots).filter(
    (l) => l.status === "Unsold"
  ).length;

  const canBidBase =
    Boolean(currentPlayer) &&
    !currentPlayer?.isSpectator &&
    !isPaused &&
    Boolean(currentLot) &&
    remainingSec > 0 &&
    currentLot?.highestBidderId !== currentPlayer?.id;

  const handlePlaceBid = async (amountCr: number) => {
    if (!currentLot) return;
    setBidErrorState(null);
    setBidding(true);
    const res = await placeBid(currentLot.celebrityId, amountCr);
    setBidding(false);
    if (!res.ok) {
      setBidErrorState({
        lotId: currentLot.celebrityId,
        msg: res.error || "Bid rejected",
      });
    }
  };

  const handleControl = async (
    action: "pause" | "resume" | "close_lot" | "skip" | "unsold_round" | "complete",
    extra?: { celebrityId?: string }
  ) => {
    if (controlling) return;
    setBidErrorState(null);
    setControlling(true);
    const res = await controlRoom(action, extra);
    setControlling(false);
    if (!res.ok && currentLot) {
      setBidErrorState({
        lotId: currentLot.celebrityId,
        msg: res.error || "Action failed",
      });
    }
  };

  const recentLotBids = room.bids
    .filter((b) => currentLot && b.celebrityId === currentLot.celebrityId)
    .slice(0, 6);

  const activePlayers = room.players.filter((p) => !p.isSpectator);

  return (
    <div className="space-y-6 relative">
      {/* Cinematic SOLD / UNSOLD Stamp Overlay */}
      <AnimatePresence>
        {stampResult && (
          <motion.div
            initial={{ opacity: 0, scale: 1.35 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center bg-black/45"
          >
            <motion.div
              initial={{ rotate: -14 }}
              animate={{ rotate: -5 }}
              onClick={() => setDismissedResultTs(stampResult.timestamp)}
              title="Click to dismiss"
              className={`pointer-events-auto cursor-pointer rounded-3xl border-4 px-10 py-6 text-center shadow-2xl ${
                stampResult.outcome === "SOLD"
                  ? "border-emerald-400 bg-zinc-950/95 shadow-emerald-500/30"
                  : "border-red-500 bg-zinc-950/95 shadow-red-500/30"
              }`}
            >
              <div
                className={`font-display text-5xl sm:text-7xl font-black tracking-widest ${
                  stampResult.outcome === "SOLD"
                    ? "text-emerald-400"
                    : "text-red-500"
                }`}
              >
                {stampResult.outcome === "SOLD" ? "SOLD!" : "AUCTION CLOSED"}
              </div>
              <div className="mt-2 text-lg font-bold text-white">
                {celebrityMap[stampResult.celebrityId]?.name}
              </div>
              {stampResult.outcome === "SOLD" ? (
                <div className="text-sm text-amber-300 font-semibold mt-1">
                  Sold to {stampResult.winnerTeam} for{" "}
                  <span className="font-mono">
                    {formatCr(stampResult.finalPriceCr)}
                  </span>
                </div>
              ) : (
                <div className="text-sm text-red-300 font-semibold mt-1">
                  UNSOLD — Moves to Unsold Redemption Pool
                </div>
              )}
              <div className="mt-2 text-[10px] uppercase tracking-widest text-zinc-500">
                Advancing to next star • Tap to dismiss
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Arena Status Bar */}
      <div className="glass-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-red-600/25 border border-red-500/40 text-red-200 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5" />
            {room.status === "unsold_round"
              ? "Round 2 • Unsold Redemption"
              : isPaused
              ? "Auction Paused"
              : "Live Auction Stage"}
          </span>
          <span className="text-zinc-300">
            Room <strong className="font-mono text-amber-300">{room.code}</strong>
          </span>
          {currentLot && (
            <span className="text-zinc-300">
              Lot{" "}
              <strong className="font-mono text-white">
                {currentLot.lotNumber} / {currentLot.totalLots}
              </strong>
            </span>
          )}
        </div>

        {/* Host Controls */}
        {isHost && (
          <div className="flex flex-wrap items-center gap-2">
            {isPaused ? (
              <motion.button
                whileTap={{ scale: 0.94 }}
                disabled={controlling}
                onClick={() => handleControl("resume")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" /> Resume
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.94 }}
                disabled={controlling}
                onClick={() => handleControl("pause")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
              >
                <Pause className="h-3.5 w-3.5" /> Pause
              </motion.button>
            )}

            {currentLot && (
              <>
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  disabled={controlling}
                  onClick={() =>
                    handleControl("close_lot", {
                      celebrityId: currentLot.celebrityId,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/25 border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-600/35 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Close Lot
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  disabled={controlling}
                  onClick={() =>
                    handleControl("skip", {
                      celebrityId: currentLot.celebrityId,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 border border-zinc-600 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
                >
                  <SkipForward className="h-3.5 w-3.5" /> Skip Lot
                </motion.button>
              </>
            )}

            <motion.button
              whileTap={{ scale: 0.94 }}
              disabled={controlling}
              onClick={() => handleControl("complete")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600/20 border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-600/30 disabled:opacity-50"
            >
              <Award className="h-3.5 w-3.5" /> End Auction
            </motion.button>
          </div>
        )}
      </div>

      {/* Intermission between Round 1 and Unsold Round */}
      {!currentLot ? (
        <div className="glass-card rounded-3xl p-8 text-center space-y-5 max-w-2xl mx-auto">
          <Sparkles className="h-12 w-12 text-amber-400 mx-auto" />
          <h2 className="font-display text-3xl font-bold gold-gradient-text">
            Round 1 Complete!
          </h2>
          <p className="text-sm text-zinc-300">
            There are currently <strong>{unsoldCount}</strong> unsold celebrities
            waiting for redemption. The Host can launch the Unsold Celebrity
            Auction Round or finalize results now.
          </p>
          {isHost ? (
            <div className="flex flex-wrap justify-center gap-3">
              {unsoldCount > 0 && (
                <button
                  onClick={() => controlRoom("unsold_round")}
                  className="gold-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
                >
                  <RefreshCw className="h-4 w-4" /> Launch Unsold Round ({unsoldCount})
                </button>
              )}
              <button
                onClick={() => controlRoom("complete")}
                className="rounded-xl border border-amber-400/40 px-6 py-3 text-sm font-semibold text-amber-200 hover:bg-amber-500/10"
              >
                Finish &amp; Reveal Winner
              </button>
            </div>
          ) : (
            <p className="text-xs text-amber-300">
              Waiting for the Host to start the Unsold Round or conclude the auction...
            </p>
          )}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Main Stage Spotlight (8 cols) */}
          <div className="lg:col-span-8 space-y-5">
            <motion.div
              key={currentLot.celebrityId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-3xl overflow-hidden border border-amber-400/35"
            >
              <div className="grid md:grid-cols-12">
                {/* Celebrity Poster */}
                <div className="md:col-span-5 relative bg-zinc-950">
                  <CelebrityAvatar
                    name={currentCeleb?.name || "Star"}
                    photoUrl={currentCeleb?.photoUrl}
                    industry={currentCeleb?.industry || "Tollywood"}
                    category={currentCeleb?.category || "Male Actors (Heroes)"}
                    className="h-72 sm:h-80 md:h-full min-h-[340px] w-full"
                    size="xl"
                  />
                  <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-black/80 border border-amber-400/40 text-amber-300">
                      {currentCeleb?.industry}
                    </span>
                    <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-red-600/85 text-white">
                      {currentCeleb?.category}
                    </span>
                  </div>
                </div>

                {/* Live Bid Console */}
                <div className="md:col-span-7 p-6 flex flex-col justify-between space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                        {currentCeleb?.name || currentLot.celebrityId}
                      </h1>
                      {currentCeleb?.tagline && (
                        <p className="text-xs text-amber-300/90 font-medium mt-0.5">
                          {currentCeleb.tagline}
                        </p>
                      )}
                    </div>

                    {/* Animated Countdown Ring */}
                    <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
                      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          stroke="rgba(255,255,255,0.1)"
                          strokeWidth="6"
                          fill="none"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          stroke={
                            isPaused
                              ? "#a1a1aa"
                              : remainingSec <= 5
                              ? "#ef4444"
                              : "#f5c451"
                          }
                          strokeWidth="6"
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={213.6}
                          strokeDashoffset={
                            213.6 - (213.6 * timerPct) / 100
                          }
                          className="transition-all duration-150"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span
                          className={`font-mono text-2xl font-extrabold ${
                            remainingSec <= 5 && !isPaused
                              ? "text-red-400 animate-pulse"
                              : "text-amber-300"
                          }`}
                        >
                          {remainingSec}
                        </span>
                        <span className="text-[9px] uppercase text-zinc-400">
                          {isPaused ? "Paused" : "Sec"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Highest Grossing Film Box */}
                  {currentCeleb && (
                    <div className="rounded-2xl bg-black/50 border border-white/10 p-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Highest-Grossing Movie</span>
                        <span className="font-mono">{currentCeleb.movieYear}</span>
                      </div>
                      <div className="font-bold text-base text-white">
                        {currentCeleb.highestMovie}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="font-mono text-lg font-extrabold text-emerald-300">
                          {formatCr(currentCeleb.highestCollectionCr)} Worldwide
                        </span>
                        {currentCeleb.isDisputedOrEstimated && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300">
                            <AlertCircle className="h-3 w-3" /> Est./Disputed
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        Source: {currentCeleb.boxOfficeSource}
                        {currentCeleb.boxOfficeNote
                          ? ` — ${currentCeleb.boxOfficeNote}`
                          : ""}
                      </div>
                    </div>
                  )}

                  {/* Price & Highest Bidder */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3.5">
                      <div className="text-[11px] uppercase tracking-wider text-amber-300/80">
                        {currentLot.highestBidderId
                          ? "Current Highest Bid"
                          : "Base Price"}
                      </div>
                      <motion.div
                        key={currentLot.currentBidCr}
                        initial={{ scale: 1.12 }}
                        animate={{ scale: 1 }}
                        className="font-mono text-2xl sm:text-3xl font-extrabold text-amber-300 mt-0.5"
                      >
                        {formatCr(currentLot.currentBidCr)}
                      </motion.div>
                    </div>

                    <div className="rounded-2xl bg-black/50 border border-white/10 p-3.5">
                      <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                        Highest Bidder
                      </div>
                      {currentLot.highestBidderId ? (
                        <div className="mt-1">
                          <div className="font-bold text-sm text-emerald-300 truncate">
                            {currentLot.highestBidderTeam}
                          </div>
                          <div className="text-xs text-zinc-400 truncate">
                            {currentLot.highestBidderName}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-zinc-500 mt-1.5 italic">
                          Awaiting opening bid...
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bid Action Paddles */}
                  <div className="space-y-2.5">
                    {currentPlayer && !currentPlayer.isSpectator ? (
                      <>
                        <div className="flex items-center justify-between text-xs text-zinc-400">
                          <span>
                            Your Remaining Purse:{" "}
                            <strong className="font-mono text-emerald-300">
                              {formatCr(currentPlayer.remainingBudgetCr)}
                            </strong>
                          </span>
                          {currentLot.highestBidderId === currentPlayer.id && (
                            <span className="text-emerald-300 font-semibold">
                              ✓ You hold the highest bid!
                            </span>
                          )}
                        </div>

                        {currentLot.highestBidderId === null ? (
                          <motion.button
                            whileTap={{ scale: 0.96 }}
                            whileHover={{ scale: 1.01 }}
                            onClick={() =>
                              handlePlaceBid(currentLot.startingPriceCr)
                            }
                            disabled={
                              !canBidBase ||
                              bidding ||
                              currentPlayer.remainingBudgetCr <
                                currentLot.startingPriceCr
                            }
                            className="gold-button w-full rounded-xl py-3.5 text-sm flex items-center justify-center gap-2"
                          >
                            <Coins className="h-4 w-4" />
                            Place Bid • {formatCr(currentLot.startingPriceCr)}
                          </motion.button>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {(room.settings.allowedIncrements?.length
                              ? room.settings.allowedIncrements
                              : ([1, 2, 5, 10] as const)
                            ).map((inc) => {
                              const nextAmt = currentLot.currentBidCr + inc;
                              const affordable =
                                currentPlayer.remainingBudgetCr >= nextAmt;
                              return (
                                <motion.button
                                  key={inc}
                                  whileTap={{ scale: 0.93 }}
                                  whileHover={{ scale: 1.02 }}
                                  onClick={() => handlePlaceBid(nextAmt)}
                                  disabled={!canBidBase || bidding || !affordable}
                                  className="gold-button rounded-xl py-3 px-2 text-xs sm:text-sm flex flex-col items-center justify-center leading-tight"
                                >
                                  <span className="font-extrabold">
                                    Place Bid +₹{inc} Cr
                                  </span>
                                  <span className="font-mono text-[10px] opacity-85">
                                    ({formatCr(nextAmt)})
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        )}

                        {bidError && (
                          <div className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-lg px-3 py-2">
                            {bidError}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="rounded-xl bg-black/50 border border-white/10 p-3 text-xs text-zinc-400 text-center">
                        {currentPlayer?.isSpectator
                          ? "Spectator Mode — watching live auction."
                          : "Join this room as a player to place live bids."}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Live Lot Bid Feed */}
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-amber-200 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-400" /> Live Bidding Activity
                </h2>
                <span className="text-xs text-zinc-400">
                  {currentLot.bidCount} bids on this lot
                </span>
              </div>
              {recentLotBids.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  No bids placed yet for {currentCeleb?.name}.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {recentLotBids.map((b, i) => (
                    <div
                      key={b.id}
                      className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl ${
                        i === 0
                          ? "bg-emerald-500/15 border border-emerald-400/30 text-emerald-200"
                          : "bg-black/40 text-zinc-300"
                      }`}
                    >
                      <span>
                        <strong>{b.teamName}</strong> ({b.playerName})
                      </span>
                      <span className="font-mono font-bold">
                        {formatCr(b.amountCr)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Franchise Purses & Squad Counts (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-amber-200 flex items-center gap-2">
                  <Users className="h-4 w-4 text-amber-400" /> Franchise Purses
                </h2>
                <Link
                  href="/leaderboard"
                  className="text-xs text-amber-300 hover:underline"
                >
                  Leaderboard →
                </Link>
              </div>

              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {activePlayers.map((p) => {
                  const pct = Math.max(
                    0,
                    Math.round(
                      (p.remainingBudgetCr / Math.max(1, p.startingBudgetCr)) *
                        100
                    )
                  );
                  const boughtCount = Object.values(room.lots).filter(
                    (l) => l.status === "Sold" && l.soldToPlayerId === p.id
                  ).length;
                  const isLeading = currentLot?.highestBidderId === p.id;

                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl border p-3.5 transition ${
                        isLeading
                          ? "border-emerald-400/60 bg-emerald-500/10"
                          : "border-white/10 bg-black/45"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-lg">
                            {p.teamLogo.startsWith("data:") ? "🎬" : p.teamLogo}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-white truncate flex items-center gap-1">
                              {p.teamName}
                              {p.isAi && (
                                <span className="text-[9px] px-1 rounded bg-red-500/20 text-red-300">
                                  AI
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {p.name} • {boughtCount} stars
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono text-xs font-bold text-emerald-300">
                            {formatCr(p.remainingBudgetCr)}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            Spent {formatCr(p.spentCr)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
