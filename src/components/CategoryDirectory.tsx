"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ExternalLink,
  Film,
  Search,
  Sparkles,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { formatCr } from "@/lib/auction-utils";
import { CelebrityCategory, FILM_INDUSTRIES } from "@/types/auction";

interface CategoryDirectoryProps {
  category: CelebrityCategory;
  title: string;
  allLabel: string;
  subtitle: string;
  accentLabel: string;
}

export function CategoryDirectory({
  category,
  title,
  allLabel,
  subtitle,
  accentLabel,
}: CategoryDirectoryProps) {
  const { celebrities, loadingCelebrities, room } = useAuction();
  const [industry, setIndustry] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<string>("popularity");

  const categoryPool = useMemo(
    () => celebrities.filter((c) => c.category === category),
    [celebrities, category]
  );

  const countsByIndustry = useMemo(() => {
    const map: Record<string, number> = { All: categoryPool.length };
    for (const ind of FILM_INDUSTRIES) map[ind] = 0;
    for (const c of categoryPool) {
      map[c.industry] = (map[c.industry] || 0) + 1;
    }
    return map;
  }, [categoryPool]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = categoryPool.filter((c) => {
      if (industry !== "All" && c.industry !== industry) return false;
      if (q) {
        const hitName = c.name.toLowerCase().includes(q);
        const hitMovie = c.highestMovie.toLowerCase().includes(q);
        const hitPopular = (c.popularMovies || []).some((m) =>
          m.toLowerCase().includes(q)
        );
        const hitCareer = (c.careerInfo || "").toLowerCase().includes(q);
        if (!hitName && !hitMovie && !hitPopular && !hitCareer) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "alpha_asc":
          return a.name.localeCompare(b.name);
        case "alpha_desc":
          return b.name.localeCompare(a.name);
        case "price_desc":
          return b.basePriceCr - a.basePriceCr;
        case "price_asc":
          return a.basePriceCr - b.basePriceCr;
        case "year_desc":
          return b.movieYear - a.movieYear;
        case "popularity":
        default:
          return b.highestCollectionCr - a.highestCollectionCr;
      }
    });

    return list;
  }, [categoryPool, industry, search, sortBy]);

  const playerLookup = useMemo(() => {
    if (!room) return {};
    return Object.fromEntries(room.players.map((p) => [p.id, p]));
  }, [room]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
            {accentLabel}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold gold-gradient-text mt-1">
            {title} ({filtered.length})
          </h1>
          <p className="text-sm text-zinc-400 mt-1 max-w-2xl">{subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/heroes"
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              category === "Male Actors (Heroes)"
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-zinc-700 text-zinc-300 hover:border-amber-400/40"
            }`}
          >
            Heroes
          </Link>
          <Link
            href="/heroines"
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              category === "Female Actors (Heroines)"
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-zinc-700 text-zinc-300 hover:border-amber-400/40"
            }`}
          >
            Heroines
          </Link>
          <Link
            href="/directors"
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              category === "Directors"
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-zinc-700 text-zinc-300 hover:border-amber-400/40"
            }`}
          >
            Directors
          </Link>
          <Link
            href="/movies"
            className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-red-500/40 bg-red-500/10 text-red-200 hover:bg-red-500/20"
          >
            2026 Box Office →
          </Link>
        </div>
      </div>

      {/* Industry Filter Tabs + Search + Sort */}
      <div className="glass-card rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setIndustry("All")}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
              industry === "All"
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-zinc-700/80 bg-black/40 text-zinc-300 hover:border-amber-400/40"
            }`}
          >
            {allLabel} ({countsByIndustry.All || 0})
          </button>

          {FILM_INDUSTRIES.map((ind) => (
            <button
              key={ind}
              onClick={() => setIndustry(ind)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
                industry === ind
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-zinc-700/80 bg-black/40 text-zinc-300 hover:border-amber-400/40"
              }`}
            >
              {ind} ({countsByIndustry[ind] || 0})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
          <div className="sm:col-span-2 relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${title.toLowerCase()} by name, movie, or career...`}
              className="w-full rounded-xl bg-black/50 border border-zinc-700/80 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl bg-black/50 border border-zinc-700/80 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="popularity">Sort: Popularity / Box Office ↓</option>
            <option value="alpha_asc">Sort: Alphabetical (A–Z)</option>
            <option value="alpha_desc">Sort: Alphabetical (Z–A)</option>
            <option value="price_desc">Sort: Auction Base Price ↓</option>
            <option value="price_asc">Sort: Auction Base Price ↑</option>
            <option value="year_desc">Sort: Latest Release Year ↓</option>
          </select>
        </div>
      </div>

      {/* Cards */}
      {loadingCelebrities ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-96 rounded-2xl bg-zinc-900/60 animate-pulse border border-white/5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <Sparkles className="h-8 w-8 text-amber-400 mx-auto" />
          <div className="font-semibold text-white">No profiles matched</div>
          <p className="text-xs text-zinc-400">
            Try switching industry tabs or clearing your search query.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((celeb, idx) => {
            const lot = room?.lots?.[celeb.id];
            const status = lot?.status || "Available";
            const currentBid = lot?.currentBidCr ?? celeb.basePriceCr;
            const buyer = lot?.soldToPlayerId
              ? playerLookup[lot.soldToPlayerId]
              : null;

            return (
              <motion.div
                key={celeb.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.015, 0.25) }}
                className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between hover:border-amber-400/55 hover:-translate-y-0.5 transition"
              >
                <div>
                  <div className="relative">
                    <CelebrityAvatar
                      name={celeb.name}
                      photoUrl={celeb.photoUrl}
                      industry={celeb.industry}
                      category={celeb.category}
                      className="h-56 w-full"
                      size="lg"
                    />
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow ${
                        status === "Sold"
                          ? "bg-emerald-500 text-zinc-950"
                          : status === "Unsold"
                          ? "bg-red-500 text-white"
                          : "bg-amber-400 text-zinc-950"
                      }`}
                    >
                      {status}
                    </span>
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/80 border border-amber-400/35 text-amber-200">
                      {celeb.industry}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white leading-snug">
                        {celeb.name}
                      </h3>
                      {celeb.tagline && (
                        <p className="text-xs text-amber-300 font-medium">
                          {celeb.tagline}
                        </p>
                      )}
                      {celeb.careerInfo && (
                        <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">
                          {celeb.careerInfo}
                        </p>
                      )}
                    </div>

                    {/* Popular Movies */}
                    {celeb.popularMovies && celeb.popularMovies.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {celeb.popularMovies.slice(0, 3).map((mv) => (
                          <span
                            key={mv}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-zinc-300"
                          >
                            <Film className="h-2.5 w-2.5 text-amber-400" />
                            {mv}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Financial Snapshot */}
                    <div className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span>Top Grosser ({celeb.movieYear})</span>
                        {celeb.verdict && (
                          <span className="text-[10px] font-semibold text-amber-300">
                            {celeb.verdict}
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-sm text-amber-100 truncate">
                        {celeb.highestMovie}
                      </div>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className="font-mono text-base font-bold text-emerald-300">
                          {formatCr(celeb.highestCollectionCr)}
                        </span>
                        {celeb.isDisputedOrEstimated && (
                          <span
                            title={
                              celeb.boxOfficeNote ||
                              "Estimated or disputed trade figure"
                            }
                            className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300"
                          >
                            <AlertCircle className="h-3 w-3" />
                            Est./Disputed
                          </span>
                        )}
                      </div>

                      {celeb.productionBudgetCr != null && (
                        <div className="text-[10px] text-zinc-400 flex items-center justify-between pt-0.5">
                          <span>
                            Budget:{" "}
                            <strong className="text-zinc-200 font-mono">
                              {formatCr(celeb.productionBudgetCr)}
                            </strong>
                          </span>
                          {celeb.indiaNetCr != null && (
                            <span>
                              India Net:{" "}
                              <strong className="text-zinc-200 font-mono">
                                {formatCr(celeb.indiaNetCr)}
                              </strong>
                            </span>
                          )}
                        </div>
                      )}

                      <div className="text-[10px] text-zinc-500 flex items-center gap-1 pt-0.5">
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">
                          {celeb.boxOfficeSource}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-zinc-400">Starting Price</div>
                    <div className="font-mono font-bold text-amber-300">
                      {formatCr(celeb.basePriceCr)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-zinc-400">
                      {status === "Sold" ? "Sold Price" : "Current Price"}
                    </div>
                    <div className="font-mono font-bold text-white">
                      {formatCr(
                        status === "Sold" && lot?.soldPriceCr
                          ? lot.soldPriceCr
                          : currentBid
                      )}
                    </div>
                    {buyer && (
                      <div className="text-[10px] text-emerald-300 truncate max-w-[110px]">
                        → {buyer.teamName}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
