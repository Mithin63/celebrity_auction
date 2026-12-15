"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Database,
  ExternalLink,
  Filter,
  Search,
  Sparkles,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { CelebrityAvatar } from "@/components/CelebrityAvatar";
import { formatCr } from "@/lib/auction-utils";
import { AUCTION_CATEGORIES, FILM_INDUSTRIES } from "@/types/auction";

export default function CelebritiesPage() {
  const { celebrities, loadingCelebrities, room } = useAuction();
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState<string>("All");
  const [category, setCategory] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [minCollection, setMinCollection] = useState<number>(0);
  const [maxBasePrice, setMaxBasePrice] = useState<number>(25);
  const [sortBy, setSortBy] = useState<string>("collection_desc");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = celebrities.filter((c) => {
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.highestMovie.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q) &&
        !c.industry.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (industry !== "All" && c.industry !== industry) return false;
      if (category !== "All" && c.category !== category) return false;
      if (c.highestCollectionCr < minCollection) return false;
      if (c.basePriceCr > maxBasePrice) return false;

      const lotState = room?.lots?.[c.id];
      const status = lotState?.status || "Available";
      if (statusFilter !== "All" && status !== statusFilter) return false;

      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "collection_asc":
          return a.highestCollectionCr - b.highestCollectionCr;
        case "base_desc":
          return b.basePriceCr - a.basePriceCr;
        case "base_asc":
          return a.basePriceCr - b.basePriceCr;
        case "name_asc":
          return a.name.localeCompare(b.name);
        case "year_desc":
          return b.movieYear - a.movieYear;
        case "collection_desc":
        default:
          return b.highestCollectionCr - a.highestCollectionCr;
      }
    });

    return list;
  }, [
    celebrities,
    search,
    industry,
    category,
    minCollection,
    maxBasePrice,
    statusFilter,
    sortBy,
    room,
  ]);

  const playerLookup = useMemo(() => {
    if (!room) return {};
    return Object.fromEntries(room.players.map((p) => [p.id, p]));
  }, [room]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-amber-400 font-semibold">
            <Database className="h-3.5 w-3.5" />
            Verified Indian Cinema Catalog
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
            Celebrity Database ({celebrities.length})
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Worldwide gross box office figures in Indian Crores with source
            references. Disputed or trade-estimated numbers are clearly badged.
          </p>
        </div>

        <div className="text-xs px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-400/25 text-amber-200">
          Showing <strong>{filtered.length}</strong> of{" "}
          <strong>{celebrities.length}</strong> unique film personalities
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="glass-card rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search celebrity, movie, industry..."
              className="w-full rounded-xl bg-black/50 border border-zinc-700/80 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="rounded-xl bg-black/50 border border-zinc-700/80 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="All">All Industries</option>
            {FILM_INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl bg-black/50 border border-zinc-700/80 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="All">All 10 Categories</option>
            {AUCTION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl bg-black/50 border border-zinc-700/80 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="collection_desc">Highest Collection ↓</option>
            <option value="collection_asc">Lowest Collection ↑</option>
            <option value="base_desc">Highest Base Price ↓</option>
            <option value="base_asc">Lowest Base Price ↑</option>
            <option value="year_desc">Latest Movie Year ↓</option>
            <option value="name_asc">Name (A–Z)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-white/10 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-amber-400" />
            <span>Min Collection:</span>
            <select
              value={minCollection}
              onChange={(e) => setMinCollection(Number(e.target.value))}
              className="rounded-lg bg-black/60 border border-zinc-700 px-2 py-1 text-xs"
            >
              <option value={0}>Any</option>
              <option value={100}>₹100+ Cr</option>
              <option value={250}>₹250+ Cr</option>
              <option value={500}>₹500+ Cr</option>
              <option value={1000}>₹1,000+ Cr Club</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span>Max Base Price:</span>
            <input
              type="range"
              min={5}
              max={25}
              value={maxBasePrice}
              onChange={(e) => setMaxBasePrice(Number(e.target.value))}
              className="accent-amber-400"
            />
            <span className="font-mono text-amber-300">₹{maxBasePrice} Cr</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Status:</span>
            {["All", "Available", "Sold", "Unsold"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg border text-xs transition ${
                  statusFilter === st
                    ? "bg-amber-500/20 border-amber-400 text-amber-200"
                    : "border-zinc-700 text-zinc-400 hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setSearch("");
              setIndustry("All");
              setCategory("All");
              setStatusFilter("All");
              setMinCollection(0);
              setMaxBasePrice(25);
              setSortBy("collection_desc");
            }}
            className="ml-auto text-amber-300 hover:underline"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {loadingCelebrities ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-zinc-900/60 animate-pulse border border-white/5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <Sparkles className="h-8 w-8 text-amber-400 mx-auto" />
          <div className="font-semibold text-white">No matching celebrities</div>
          <p className="text-xs text-zinc-400">
            Try clearing some filters or searching another name.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((celeb) => {
            const lot = room?.lots?.[celeb.id];
            const status = lot?.status || "Available";
            const currentBid = lot?.currentBidCr ?? celeb.basePriceCr;
            const buyer = lot?.soldToPlayerId
              ? playerLookup[lot.soldToPlayerId]
              : null;

            return (
              <div
                key={celeb.id}
                className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between hover:border-amber-400/50 transition"
              >
                <div>
                  <div className="relative">
                    <CelebrityAvatar
                      name={celeb.name}
                      photoUrl={celeb.photoUrl}
                      industry={celeb.industry}
                      category={celeb.category}
                      className="h-52 w-full"
                      size="lg"
                    />

                    {/* Status Badge */}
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

                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/75 border border-amber-400/30 text-amber-200">
                      {celeb.industry}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                        {celeb.category}
                      </div>
                      <h3 className="font-display text-lg font-bold text-white leading-snug">
                        {celeb.name}
                      </h3>
                      {celeb.tagline && (
                        <p className="text-xs text-zinc-400">{celeb.tagline}</p>
                      )}
                    </div>

                    <div className="rounded-xl bg-black/45 border border-white/10 p-3 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-400">Highest Grosser</span>
                        <span className="text-zinc-400 font-mono">
                          ({celeb.movieYear})
                        </span>
                      </div>
                      <div className="font-semibold text-sm text-amber-100 truncate">
                        {celeb.highestMovie}
                      </div>
                      <div className="flex items-center justify-between pt-1">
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
                      <div className="text-[10px] text-zinc-500 flex items-center gap-1 pt-0.5">
                        <ExternalLink className="h-2.5 w-2.5" />
                        Source: {celeb.boxOfficeSource}
                      </div>
                      {celeb.boxOfficeNote && (
                        <div className="text-[10px] text-zinc-400 italic">
                          {celeb.boxOfficeNote}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-zinc-400">Base Price</div>
                    <div className="font-mono font-bold text-amber-300">
                      {formatCr(celeb.basePriceCr)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-zinc-400">
                      {status === "Sold" ? "Sold Price" : "Current Bid"}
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
