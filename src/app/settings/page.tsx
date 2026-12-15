"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Save, SlidersHorizontal } from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import {
  AUCTION_CATEGORIES,
  AUCTION_MODES,
  AuctionMode,
  AuctionSettings,
  DEFAULT_AUCTION_SETTINGS,
  FILM_INDUSTRIES,
  WINNING_MODES,
} from "@/types/auction";
import { applyAuctionModePreset } from "@/lib/auction-utils";

export default function SettingsPage() {
  const { room, isHost, updateSettings } = useAuction();
  const [draft, setDraft] = useState<Partial<AuctionSettings>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const form: AuctionSettings = useMemo(
    () => ({
      ...(room?.settings || DEFAULT_AUCTION_SETTINGS),
      ...draft,
      teamRequirements: {
        ...(room?.settings?.teamRequirements ||
          DEFAULT_AUCTION_SETTINGS.teamRequirements),
        ...(draft.teamRequirements || {}),
      },
    }),
    [room?.settings, draft]
  );

  const setForm = (
    updater:
      | AuctionSettings
      | ((prev: AuctionSettings) => AuctionSettings)
  ) => {
    setDraft((prevDraft) => {
      const base: AuctionSettings = {
        ...(room?.settings || DEFAULT_AUCTION_SETTINGS),
        ...prevDraft,
        teamRequirements: {
          ...(room?.settings?.teamRequirements ||
            DEFAULT_AUCTION_SETTINGS.teamRequirements),
          ...(prevDraft.teamRequirements || {}),
        },
      };
      return typeof updater === "function" ? updater(base) : updater;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    const res = await updateSettings(form);
    setSaving(false);
    if (res.ok) setDraft({});
    setMsg(
      res.ok
        ? "Auction settings updated and synced across all players!"
        : res.error || "Failed to save"
    );
  };

  if (!room) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <SlidersHorizontal className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Auction Settings
        </h1>
        <p className="text-sm text-zinc-400">
          Create or join an auction room first to customize live room rules,
          budgets, countdown timers, and Dream Movie Team slots.
        </p>
        <Link href="/create" className="gold-button inline-block rounded-xl px-5 py-2.5 text-sm">
          Create Auction Room
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
            Room {room.code} Configuration
          </div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">
            Auction Settings
          </h1>
          {!isHost && (
            <p className="text-xs text-zinc-400 mt-1">
              View-only mode — only the Room Host can modify live settings.
            </p>
          )}
        </div>

        {isHost && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save & Sync Settings"}
          </button>
        )}
      </div>

      {msg && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          {msg}
        </div>
      )}

      {/* Mode, Timer, Budget, Winning Mode */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-amber-200">
          Core Auction Rules
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="text-zinc-300">Auction Mode</span>
            <select
              disabled={!isHost}
              value={form.mode}
              onChange={(e) =>
                setForm((prev) =>
                  applyAuctionModePreset(e.target.value as AuctionMode, prev)
                )
              }
              className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-white disabled:opacity-60"
            >
              {AUCTION_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="text-zinc-300">
              Starting Budget (₹ Cr){room.status !== "lobby" ? " [Locked]" : ""}
            </span>
            <input
              type="number"
              min={50}
              max={10000}
              disabled={!isHost || room.status !== "lobby"}
              value={form.startingBudgetCr}
              onChange={(e) =>
                setForm((s) => ({
                  ...s,
                  startingBudgetCr: Number(e.target.value) || 300,
                }))
              }
              className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-white font-mono disabled:opacity-60"
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="text-zinc-300">Countdown Timer</span>
            <select
              disabled={!isHost}
              value={form.countdownSeconds}
              onChange={(e) =>
                setForm((s) => ({
                  ...s,
                  countdownSeconds: Number(e.target.value) as 5 | 10 | 15 | 20 | 30,
                }))
              }
              className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-white disabled:opacity-60"
            >
              {[5, 10, 15, 20, 30].map((sec) => (
                <option key={sec} value={sec}>
                  {sec} seconds{sec === 5 ? " (Blitz)" : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="text-zinc-300">Winning Mode</span>
            <select
              disabled={!isHost}
              value={form.winningMode}
              onChange={(e) =>
                setForm((s) => ({
                  ...s,
                  winningMode: e.target.value as AuctionSettings["winningMode"],
                }))
              }
              className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-white disabled:opacity-60"
            >
              {WINNING_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Industries */}
        <div className="space-y-2">
          <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
            Active Film Industries
          </span>
          <div className="flex flex-wrap gap-2">
            {FILM_INDUSTRIES.map((ind) => {
              const active = form.industries.includes(ind);
              return (
                <button
                  type="button"
                  disabled={!isHost}
                  key={ind}
                  onClick={() =>
                    setForm((prev) => {
                      const next = active
                        ? prev.industries.filter((x) => x !== ind)
                        : [...prev.industries, ind];
                      return {
                        ...prev,
                        industries: next.length ? next : [ind],
                      };
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs ${
                    active
                      ? "border-amber-400 bg-amber-500/20 text-amber-200"
                      : "border-zinc-700 text-zinc-400"
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                  {ind}
                </button>
              );
            })}
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-2">
          <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
            Active Celebrity Categories
          </span>
          <div className="flex flex-wrap gap-2">
            {AUCTION_CATEGORIES.map((cat) => {
              const active = form.categories.includes(cat);
              return (
                <button
                  type="button"
                  disabled={!isHost}
                  key={cat}
                  onClick={() =>
                    setForm((prev) => {
                      const next = active
                        ? prev.categories.filter((x) => x !== cat)
                        : [...prev.categories, cat];
                      return {
                        ...prev,
                        categories: next.length ? next : [cat],
                      };
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs ${
                    active
                      ? "border-amber-400 bg-amber-500/20 text-amber-200"
                      : "border-zinc-700 text-zinc-400"
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dream Movie Team Requirements */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-amber-200">
            Dream Movie Team Slot Requirements
          </h2>
          <p className="text-xs text-zinc-400">
            Customize how many celebrities each studio needs in every category to
            complete their Dream Movie lineup.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {AUCTION_CATEGORIES.map((cat) => (
            <div
              key={cat}
              className="rounded-2xl bg-black/45 border border-white/10 p-3.5 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-medium text-zinc-200">{cat}</span>
              <input
                type="number"
                min={0}
                max={5}
                disabled={!isHost}
                value={form.teamRequirements[cat] ?? 0}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    teamRequirements: {
                      ...prev.teamRequirements,
                      [cat]: Math.min(5, Math.max(0, Number(e.target.value) || 0)),
                    },
                  }))
                }
                className="w-14 rounded-lg bg-zinc-900 border border-amber-400/30 px-2 py-1 text-center font-mono text-sm text-amber-300 disabled:opacity-60"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
