"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Clock,
  Coins,
  Film,
  Flame,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import {
  AUCTION_CATEGORIES,
  DEFAULT_TEAM_REQUIREMENTS,
  WINNING_MODES,
} from "@/types/auction";

export default function RulesPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-2">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400 font-semibold">
          <BookOpen className="h-4 w-4" /> Official Rulebook
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text">
          Cine Auction – Game Rules &amp; Scoring
        </h1>
        <p className="text-sm text-zinc-300">
          Everything you need to outsmart rival studio bosses and build the
          highest-scoring Dream Cinema Team.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-lg">
            <Users className="h-5 w-5" /> 1. Multiplayer Rooms &amp; Roles
          </div>
          <ul className="text-sm text-zinc-300 space-y-2 list-disc list-inside">
            <li>Supports <strong>2 to 20 active players</strong> per private room, plus unlimited spectators if enabled.</li>
            <li>Share the 6-character Room Code or direct invite link so friends can join on mobile or desktop.</li>
            <li>The Host controls auction start, pause/resume, celebrity skipping, unsold round launch, and rule settings.</li>
            <li>Single-Player Demo Mode lets you test strategies immediately against 4 smart AI studio owners.</li>
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-lg">
            <Coins className="h-5 w-5" /> 2. Virtual Purse &amp; Budget Rules
          </div>
          <ul className="text-sm text-zinc-300 space-y-2 list-disc list-inside">
            <li>Every active player begins with an equal purse (₹100 Cr to ₹1,000 Cr or custom host budget).</li>
            <li><strong>All amounts are 100% virtual game currency</strong> — no real money is ever involved.</li>
            <li>Server-side atomic validation prevents anyone from bidding beyond their remaining budget.</li>
            <li>Winning bids are immediately deducted from your remaining purse and added to total spent.</li>
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-lg">
            <Clock className="h-5 w-5" /> 3. Live Bidding &amp; Countdown
          </div>
          <ul className="text-sm text-zinc-300 space-y-2 list-disc list-inside">
            <li>Bidding starts at each celebrity&apos;s Base Price. First bidder claims the opening price.</li>
            <li>Quick bid increments available: <strong>+₹1 Cr, +₹2 Cr, +₹5 Cr, and +₹10 Cr</strong>.</li>
            <li>Each valid bid resets the countdown timer (configurable: <strong>5s Blitz, 10s, 15s, 20s, or 30s</strong>), validated strictly on the server.</li>
            <li>When the timer hits zero, the highest bidder is automatically declared <strong>SOLD</strong>.</li>
            <li>Atomic database transactions lock each lot so no celebrity can be sold to two teams simultaneously.</li>
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-lg">
            <RefreshCw className="h-5 w-5" /> 4. Unsold Celebrity Round
          </div>
          <ul className="text-sm text-zinc-300 space-y-2 list-disc list-inside">
            <li>Celebrities who receive zero bids in Round 1 are marked <strong>UNSOLD</strong>.</li>
            <li>After Round 1 concludes, the Host can launch the dedicated <strong>Unsold Celebrity Auction Round</strong>.</li>
            <li>This gives budget-conscious teams a second chance to complete missing Dream Team slots!</li>
          </ul>
        </div>
      </div>

      {/* Default Dream Team Requirements */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-lg">
          <Film className="h-5 w-5" /> 5. Default Dream Movie Team Lineup
        </div>
        <p className="text-sm text-zinc-400">
          Host can customize slot counts per category in Auction Settings. Default
          squad requirements:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {AUCTION_CATEGORIES.map((cat) => (
            <div
              key={cat}
              className="rounded-xl bg-black/45 border border-white/10 p-3 flex flex-col justify-between"
            >
              <span className="text-xs text-zinc-300 font-medium">{cat}</span>
              <span className="font-mono text-lg font-bold text-amber-300 mt-1">
                {DEFAULT_TEAM_REQUIREMENTS[cat]} slot
                {DEFAULT_TEAM_REQUIREMENTS[cat] === 1 ? "" : "s"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Winning Modes & ROI */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-amber-300 font-display font-bold text-lg">
          <Trophy className="h-5 w-5" /> 6. ROI Score &amp; Winning Modes
        </div>
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-4 font-mono text-sm text-amber-200">
          ROI Score = Combined Highest Movie Collections (₹ Cr) ÷ Total Auction Spending (₹ Cr)
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {WINNING_MODES.map((mode) => (
            <div
              key={mode}
              className="rounded-xl bg-black/40 border border-white/10 p-3.5"
            >
              <div className="font-semibold text-sm text-white flex items-center gap-1.5">
                <Award className="h-4 w-4 text-amber-400" /> {mode}
              </div>
              <div className="text-xs text-zinc-400 mt-1">
                {mode === "Highest Combined Collection" &&
                  "Ranks teams by total combined historical highest-grossing movie collections of purchased stars."}
                {mode === "Best Budget Management" &&
                  "Rewards completing your required movie crew while retaining maximum unspent purse."}
                {mode === "Highest ROI" &&
                  "Crowns the sharpest bargain-hunter with the highest Collection-to-Spend ratio."}
                {mode === "Best Complete Movie Team" &&
                  "Prioritizes 100% Dream Team slot completion first, breaking ties by combined collection."}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-red-950/40 border border-red-500/30 p-4 flex items-start gap-3 text-xs text-red-200">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Box Office Disclaimer:</strong> Combined historical movie
            collections are used purely as fictional game scores for entertainment
            and do not represent predicted box office revenue for any future
            collaboration. Worldwide gross figures cite public trade trackers
            and clearly note disputed or estimated numbers.
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 justify-center pt-2">
        <Link href="/create" className="gold-button rounded-xl px-6 py-3 text-sm inline-flex items-center gap-2">
          <Flame className="h-4 w-4" /> Start an Auction Now
        </Link>
        <Link
          href="/celebrities"
          className="rounded-xl border border-amber-400/35 px-6 py-3 text-sm font-semibold text-amber-200 hover:bg-amber-500/10 inline-flex items-center gap-2"
        >
          <ShieldCheck className="h-4 w-4" /> Inspect Celebrity Database
        </Link>
      </div>
    </div>
  );
}
