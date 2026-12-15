"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  Bot,
  Crown,
  Database,
  Film,
  Flame,
  Gavel,
  Layers,
  PlusCircle,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { formatCr } from "@/lib/auction-utils";
import { AUCTION_CATEGORIES, FILM_INDUSTRIES } from "@/types/auction";

export default function HomePage() {
  const router = useRouter();
  const { celebrities, room, createRoom } = useAuction();
  const [startingDemo, setStartingDemo] = useState(false);

  const marqueeStars = celebrities
    .filter((c) => c.photoUrl)
    .slice(0, 8);

  const handleQuickDemo = async () => {
    setStartingDemo(true);
    const res = await createRoom({
      roomName: "All-India AI Demo Gala",
      hostName: "Director You",
      teamName: "Golden Reel Studios",
      teamLogo: "👑",
      movieTitle: "Bharat Blockbuster",
      isSinglePlayerDemo: true,
      settings: {
        startingBudgetCr: 300,
        countdownSeconds: 15,
        defaultIncrementCr: 2,
        maxLots: 30,
      },
    });
    setStartingDemo(false);
    if (res.ok) {
      router.push("/lobby");
    }
  };

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-500/30 glass-card p-6 sm:p-10 lg:p-12">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-red-600/15 blur-3xl pointer-events-none" />

        <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-amber-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Live IPL-Style Indian Cinema Fantasy Auction
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight"
            >
              <span className="gold-gradient-text">CINE AUCTION</span>
              <span className="block text-white mt-1 text-2xl sm:text-3xl lg:text-4xl font-bold">
                Build Your Dream Cinema Team
              </span>
            </motion.h1>

            <p className="text-zinc-300 text-sm sm:text-base max-w-2xl leading-relaxed">
              Draft pan-India superstars, visionary directors, iconic villains, and
              chart-topping composers across Tollywood, Bollywood, Kollywood,
              Mollywood &amp; Sandalwood. Outbid friends in real time with
              custom budgets, atomic bidding, and live box-office ROI scoring.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/create"
                className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
              >
                <PlusCircle className="h-4 w-4" />
                Create Auction Room
              </Link>

              <Link
                href="/join"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-5 py-3 text-sm font-semibold text-amber-200 hover:bg-amber-500/20 transition"
              >
                <UserPlus className="h-4 w-4" />
                Join via Room Code
              </Link>

              <button
                onClick={handleQuickDemo}
                disabled={startingDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-600/20 px-5 py-3 text-sm font-semibold text-red-200 hover:bg-red-600/30 transition disabled:opacity-50"
              >
                <Bot className="h-4 w-4" />
                {startingDemo ? "Launching AI Demo..." : "Play Single-Player AI Demo"}
              </button>

              {room && (
                <Link
                  href={room.status === "lobby" ? "/lobby" : "/arena"}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                >
                  <Gavel className="h-4 w-4" />
                  Resume Room ({room.code})
                </Link>
              )}
            </div>

            {/* Key Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  {celebrities.length || 334}+
                </div>
                <div className="text-xs text-zinc-400">Unique Film Icons</div>
              </div>
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  {AUCTION_CATEGORIES.length}
                </div>
                <div className="text-xs text-zinc-400">Cinema Categories</div>
              </div>
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  {FILM_INDUSTRIES.length}
                </div>
                <div className="text-xs text-zinc-400">Indian Industries</div>
              </div>
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  2–20
                </div>
                <div className="text-xs text-zinc-400">Live Players + Spectators</div>
              </div>
            </div>
          </div>

          {/* Marquee Spotlight Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {marqueeStars.slice(0, 4).map((star, idx) => (
              <motion.div
                key={star.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + idx * 0.06 }}
                className="group relative rounded-2xl overflow-hidden border border-amber-400/25 bg-zinc-900/90 shadow-xl"
              >
                <CelebrityAvatar
                  name={star.name}
                  photoUrl={star.photoUrl}
                  industry={star.industry}
                  category={star.category}
                  className="h-44 sm:h-48 w-full group-hover:scale-105 transition-transform duration-500"
                  size="lg"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                    {star.industry}
                  </div>
                  <div className="font-bold text-sm text-white truncate">
                    {star.name}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-300 mt-0.5">
                    <span className="truncate">{star.highestMovie}</span>
                    <span className="font-mono text-emerald-300 font-semibold ml-1 shrink-0">
                      {formatCr(star.highestCollectionCr)}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Auction Experience Pillars */}
      <section className="grid md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-6 space-y-2.5">
          <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
            <Gavel className="h-5 w-5" />
          </div>
          <h3 className="font-display text-lg font-bold text-amber-200">
            Real-Time IPL Bidding Stage
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Live synchronized countdown timers (10–30s), atomic bid locking,
            custom ₹1–₹10 Cr paddles, SOLD &amp; UNSOLD stamps, and Round 2 unsold
            redemption.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-2.5">
          <div className="h-10 w-10 rounded-xl bg-red-500/15 border border-red-400/30 flex items-center justify-center text-red-300">
            <Film className="h-5 w-5" />
          </div>
          <h3 className="font-display text-lg font-bold text-amber-200">
            Dream Movie Lineup Builder
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Assemble a complete crew: Hero, Heroine, Director, Composer, Villain,
            2 Supporting Actors, Comedian, Cinematographer &amp; Editor under a
            custom movie title.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-2.5">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
            <Trophy className="h-5 w-5" />
          </div>
          <h3 className="font-display text-lg font-bold text-amber-200">
            4 Winning Modes &amp; ROI Score
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Compete for Highest Combined Collection, Best Budget Management,
            Highest ROI (Collection ÷ Spend), or Best Complete Movie Team.
          </p>
        </div>
      </section>

      {/* Quick Navigation Hub */}
      <section className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-300">
              Explore All Auction Arenas &amp; Tools
            </h2>
            <p className="text-xs text-zinc-400">
              Jump directly to any stage of your Cine Auction event
            </p>
          </div>
          <Link
            href="/celebrities"
            className="text-xs font-semibold text-amber-300 hover:underline flex items-center gap-1"
          >
            <Database className="h-3.5 w-3.5" /> Browse all {celebrities.length}{" "}
            celebrities →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { href: "/create", title: "Create Auction Room", desc: "Host 2–20 players or AI demo", icon: PlusCircle },
            { href: "/join", title: "Join Auction Room", desc: "Enter 6-char code or spectate", icon: UserPlus },
            { href: "/lobby", title: "Multiplayer Lobby", desc: "Ready status & invite link", icon: Users },
            { href: "/arena", title: "Live Auction Arena", desc: "Real-time bidding & gavel", icon: Flame },
            { href: "/celebrities", title: "Celebrity Database", desc: "330+ stars & box office data", icon: Database },
            { href: "/settings", title: "Auction Settings", desc: "Modes, budgets & team slots", icon: Layers },
            { href: "/my-team", title: "My Dream Team", desc: "Movie title & squad lineup", icon: Film },
            { href: "/leaderboard", title: "Live Leaderboard", desc: "ROI scores & team rankings", icon: Trophy },
            { href: "/teams", title: "All Player Teams", desc: "Inspect rival franchises", icon: Crown },
            { href: "/unsold", title: "Unsold Celebrities", desc: "Round 2 redemption pool", icon: Gavel },
            { href: "/results", title: "Final Results", desc: "Trophy ceremony & exports", icon: Award },
            { href: "/admin", title: "Admin Dashboard", desc: "Edit stars, CSV/JSON & host ops", icon: ShieldIcon },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="rounded-2xl border border-white/10 bg-black/35 hover:border-amber-400/50 hover:bg-amber-500/5 p-4 transition group"
              >
                <Icon className="h-5 w-5 text-amber-400 mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-sm text-white">
                  {card.title}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">{card.desc}</div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ShieldIcon(props: { className?: string }) {
  return <Crown {...props} />;
}
