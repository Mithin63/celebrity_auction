"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  BarChart3,
  Bot,
  Clapperboard,
  Crown,
  Database,
  Film,
  Flame,
  Layers,
  PlusCircle,
  Shield,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { formatCr } from "@/lib/auction-utils";
import { AUCTION_CATEGORIES, FILM_INDUSTRIES } from "@/types/auction";

export default function HomePage() {
  const router = useRouter();
  const { celebrities, movies, room, createRoom } = useAuction();
  const [startingDemo, setStartingDemo] = useState(false);

  const marqueeStars = celebrities
    .filter((c) => c.photoUrl)
    .slice(0, 8);

  const heroesCount = celebrities.filter(
    (c) => c.category === "Male Actors (Heroes)"
  ).length;
  const heroinesCount = celebrities.filter(
    (c) => c.category === "Female Actors (Heroines)"
  ).length;
  const directorsCount = celebrities.filter(
    (c) => c.category === "Directors"
  ).length;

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
              2026 Live Cinema Fantasy Auction • Updated Dec 15, 2026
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
              Draft superstars, heroines, and visionary directors across
              Bollywood, Tollywood, Kollywood, Mollywood, Sandalwood, Hollywood
              &amp; Regional Indian Cinema. Outbid rivals in real time with 5s
              blitz or standard timers and verified 2026 box office financials.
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
                  <Flame className="h-4 w-4" />
                  Resume Room ({room.code})
                </Link>
              )}
            </div>

            {/* Key Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  {celebrities.length || 413}+
                </div>
                <div className="text-xs text-zinc-400">Verified Personalities</div>
              </div>
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  {FILM_INDUSTRIES.length}
                </div>
                <div className="text-xs text-zinc-400">Film Industries</div>
              </div>
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  {movies.length || 46}+
                </div>
                <div className="text-xs text-zinc-400">2026 Tracked Movies</div>
              </div>
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5">
                <div className="text-2xl font-display font-bold text-amber-300">
                  5s–30s
                </div>
                <div className="text-xs text-zinc-400">Server-Locked Timers</div>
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

      {/* Primary Dedicated Category Portals: HEROES, HEROINES, DIRECTORS + 2026 BOX OFFICE */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/heroes"
          className="glass-card rounded-3xl p-6 space-y-3 border border-amber-400/30 hover:border-amber-400 transition group"
        >
          <div className="flex items-center justify-between">
            <div className="h-11 w-11 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 group-hover:scale-110 transition-transform">
              <UserCheck className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 font-bold">
              {heroesCount} Profiles
            </span>
          </div>
          <h2 className="font-display text-xl font-bold gold-gradient-text">
            HEROES
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Explore male lead stars across Tollywood, Bollywood, Kollywood,
            Mollywood, Sandalwood, Hollywood &amp; Regional cinema.
          </p>
        </Link>

        <Link
          href="/heroines"
          className="glass-card rounded-3xl p-6 space-y-3 border border-rose-400/30 hover:border-rose-400 transition group"
        >
          <div className="flex items-center justify-between">
            <div className="h-11 w-11 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 group-hover:scale-110 transition-transform">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 font-bold">
              {heroinesCount} Profiles
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-rose-200">
            HEROINES
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Browse leading actresses with industry filters, popular movies,
            career highlights, and verified worldwide collections.
          </p>
        </Link>

        <Link
          href="/directors"
          className="glass-card rounded-3xl p-6 space-y-3 border border-emerald-400/30 hover:border-emerald-400 transition group"
        >
          <div className="flex items-center justify-between">
            <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 group-hover:scale-110 transition-transform">
              <Clapperboard className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-bold">
              {directorsCount} Profiles
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-emerald-200">
            DIRECTORS
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Discover master Indian &amp; Hollywood filmmakers with career filmography
            and 2026 box office track records.
          </p>
        </Link>

        <Link
          href="/movies"
          className="glass-card rounded-3xl p-6 space-y-3 border border-amber-400/30 hover:border-amber-400 transition group"
        >
          <div className="flex items-center justify-between">
            <div className="h-11 w-11 rounded-2xl bg-red-500/15 border border-red-400/35 flex items-center justify-center text-red-300 group-hover:scale-110 transition-transform">
              <BarChart3 className="h-5 w-5" />
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-red-500/15 text-red-300 font-bold">
              Dec 2026
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-amber-200">
            2026 BOX OFFICE
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Budgets, India Net, India Gross, Overseas, Worldwide totals, and
            Verdicts updated to 15 December 2026.
          </p>
        </Link>
      </section>

      {/* Quick Navigation Hub */}
      <section className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-300">
              Explore All Auction Arenas &amp; Tools
            </h2>
            <p className="text-xs text-zinc-400">
              {AUCTION_CATEGORIES.length} auction categories • Seamless live
              multiplayer synchronization
            </p>
          </div>
          <Link
            href="/celebrities"
            className="text-xs font-semibold text-amber-300 hover:underline flex items-center gap-1"
          >
            <Database className="h-3.5 w-3.5" /> Browse full{" "}
            {celebrities.length}-star catalog →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { href: "/create", title: "Create Auction Room", desc: "5s blitz or 10–30s timers", icon: PlusCircle },
            { href: "/join", title: "Join Auction Room", desc: "Enter 6-char code or spectate", icon: UserPlus },
            { href: "/lobby", title: "Multiplayer Lobby", desc: "Ready status & invite link", icon: Users },
            { href: "/arena", title: "Live Auction Arena", desc: "Real-time Place Bid stage", icon: Flame },
            { href: "/heroes", title: "Heroes Directory", desc: "7-industry male star filters", icon: UserCheck },
            { href: "/heroines", title: "Heroines Directory", desc: "7-industry actress filters", icon: Sparkles },
            { href: "/directors", title: "Directors Directory", desc: "7-industry filmmaker filters", icon: Clapperboard },
            { href: "/movies", title: "2026 Movie Financials", desc: "Budgets, Net, Gross & Verdicts", icon: BarChart3 },
            { href: "/my-team", title: "My Dream Team", desc: "Movie title & squad lineup", icon: Film },
            { href: "/leaderboard", title: "Live Leaderboard", desc: "ROI scores & team rankings", icon: Trophy },
            { href: "/teams", title: "All Player Teams", desc: "Inspect rival franchises", icon: Crown },
            { href: "/unsold", title: "Unsold Celebrities", desc: "Round 2 redemption pool", icon: Layers },
            { href: "/results", title: "Final Results", desc: "Trophy ceremony & exports", icon: Award },
            { href: "/admin", title: "Admin Dashboard", desc: "Auth CRUD, movies & host ops", icon: Shield },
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
