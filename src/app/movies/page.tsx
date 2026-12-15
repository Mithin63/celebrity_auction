"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  ExternalLink,
  Search,
  TrendingUp,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { formatCr } from "@/lib/auction-utils";
import { FILM_INDUSTRIES } from "@/types/auction";

export default function MoviesFinancialsPage() {
  const { movies, loadingMovies } = useAuction();
  const [industry, setIndustry] = useState<string>("All");
  const [yearFilter, setYearFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<string>("ww_desc");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = movies.filter((m) => {
      if (industry !== "All" && m.industry !== industry) return false;
      if (yearFilter !== "All" && String(m.releaseYear) !== yearFilter)
        return false;
      if (q) {
        const hitName = m.movieName.toLowerCase().includes(q);
        const hitDir = (m.director || "").toLowerCase().includes(q);
        const hitCast = (m.leadCast || []).some((a) =>
          a.toLowerCase().includes(q)
        );
        if (!hitName && !hitDir && !hitCast) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "budget_desc":
          return (b.productionBudgetCr || 0) - (a.productionBudgetCr || 0);
        case "india_net_desc":
          return (b.indiaNetCr || 0) - (a.indiaNetCr || 0);
        case "year_desc":
          return b.releaseYear - a.releaseYear;
        case "ww_desc":
        default:
          return b.worldwideGrossCr - a.worldwideGrossCr;
      }
    });

    return list;
  }, [movies, industry, yearFilter, search, sortBy]);

  const industrySummary = useMemo(() => {
    return FILM_INDUSTRIES.map((ind) => {
      const items = movies.filter((m) => m.industry === ind);
      const totalWW = items.reduce((s, m) => s + m.worldwideGrossCr, 0);
      const top = items[0];
      return {
        industry: ind,
        count: items.length,
        totalWW,
        topMovie: top?.movieName || "—",
        topGross: top?.worldwideGrossCr || 0,
      };
    }).sort((a, b) => b.totalWW - a.totalWW);
  }, [movies]);

  const maxSummaryWW = Math.max(1, ...industrySummary.map((s) => s.totalWW));

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-amber-400 font-semibold">
            <BarChart3 className="h-3.5 w-3.5" /> Updated as of 15 December 2026
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold gold-gradient-text mt-1">
            2026 Movie Budgets &amp; Box Office ({filtered.length})
          </h1>
          <p className="text-sm text-zinc-400 mt-1 max-w-2xl">
            Verified production budgets, India Net, India Gross, Overseas, and
            Worldwide Gross collections in ₹ Crores. Estimates, disputed figures,
            and ongoing runs are explicitly labeled.
          </p>
        </div>

        <div className="text-xs px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-400/25 text-amber-200">
          Last Synced: <strong>15 Dec 2026</strong>
        </div>
      </div>

      {/* Industry Comparison Financial Chart */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-amber-200 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-amber-400" /> Tracked Worldwide
            Gross by Industry
          </h2>
          <span className="text-[11px] text-zinc-400">
            Includes Hollywood USD→₹ Cr equivalents (~₹85/$)
          </span>
        </div>

        <div className="space-y-3">
          {industrySummary.map((s) => {
            const pct = Math.max(
              3,
              Math.round((s.totalWW / maxSummaryWW) * 100)
            );
            return (
              <div key={s.industry} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-white">
                    {s.industry}{" "}
                    <span className="text-zinc-400 font-normal">
                      ({s.count} films • Top: {s.topMovie})
                    </span>
                  </span>
                  <span className="font-mono font-bold text-emerald-300">
                    {formatCr(Math.round(s.totalWW))}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setIndustry("All")}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${
              industry === "All"
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-zinc-700 text-zinc-300"
            }`}
          >
            All Industries
          </button>
          {FILM_INDUSTRIES.map((ind) => (
            <button
              key={ind}
              onClick={() => setIndustry(ind)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                industry === ind
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-zinc-700 text-zinc-300"
              }`}
            >
              {ind}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          <div className="sm:col-span-2 relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search movie, director, or cast..."
              className="w-full rounded-xl bg-black/50 border border-zinc-700 pl-10 pr-4 py-2 text-sm text-white"
            />
          </div>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-sm text-white"
          >
            <option value="All">All Years</option>
            <option value="2026">2026 Releases</option>
            <option value="2025">2025 Releases</option>
            <option value="2024">2024 Releases</option>
            <option value="2023">2023 Releases</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-sm text-white"
          >
            <option value="ww_desc">Worldwide Gross ↓</option>
            <option value="india_net_desc">India Net ↓</option>
            <option value="budget_desc">Production Budget ↓</option>
            <option value="year_desc">Release Year ↓</option>
          </select>
        </div>
      </div>

      {/* Financials Table */}
      {loadingMovies ? (
        <div className="h-64 rounded-3xl bg-zinc-900/60 animate-pulse" />
      ) : (
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-black/70 uppercase tracking-wider text-amber-300 border-b border-white/10">
                <tr>
                  <th className="px-4 py-3.5">Movie &amp; Credits</th>
                  <th className="px-4 py-3.5">Industry</th>
                  <th className="px-4 py-3.5">Budget</th>
                  <th className="px-4 py-3.5">India Net</th>
                  <th className="px-4 py-3.5">India Gross</th>
                  <th className="px-4 py-3.5">Overseas</th>
                  <th className="px-4 py-3.5">Worldwide Gross</th>
                  <th className="px-4 py-3.5">Verdict &amp; Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-white/5 align-top">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-sm text-white">
                        {m.movieName}{" "}
                        <span className="font-mono text-xs text-zinc-400">
                          ({m.releaseYear})
                        </span>
                      </div>
                      {m.director && (
                        <div className="text-[11px] text-zinc-400">
                          Dir: {m.director}
                        </div>
                      )}
                      {m.leadCast && m.leadCast.length > 0 && (
                        <div className="text-[11px] text-zinc-500">
                          {m.leadCast.join(", ")}
                        </div>
                      )}
                      {m.financialNote && (
                        <div className="text-[10px] text-amber-300/80 italic mt-1 max-w-xs">
                          {m.financialNote}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-amber-200 font-medium">
                      {m.industry}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-200">
                      {m.productionBudgetCr != null
                        ? formatCr(m.productionBudgetCr)
                        : "N/A"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-200">
                      {m.indiaNetCr != null ? formatCr(m.indiaNetCr) : "N/A"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-200">
                      {m.indiaGrossCr != null
                        ? formatCr(m.indiaGrossCr)
                        : "N/A"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-200">
                      {m.overseasGrossCr != null
                        ? formatCr(m.overseasGrossCr)
                        : "N/A"}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-extrabold text-sm text-emerald-300">
                      {formatCr(m.worldwideGrossCr)}
                    </td>
                    <td className="px-4 py-3.5 space-y-1">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          m.verdict === "Flop"
                            ? "bg-red-500/20 text-red-300"
                            : m.verdict === "Average"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {m.verdict}
                      </span>
                      {m.isProvisional && (
                        <span className="block text-[10px] text-sky-300 font-semibold">
                          Provisional / Running
                        </span>
                      )}
                      {m.isEstimatedOrDisputed && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                          <AlertCircle className="h-3 w-3" /> Est./Disputed
                        </span>
                      )}
                      <div className="text-[10px] text-zinc-500 flex items-center gap-1">
                        <ExternalLink className="h-2.5 w-2.5" />
                        {m.source}
                      </div>
                      <div className="text-[10px] text-zinc-600 font-mono">
                        Updated: {m.lastUpdated}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
