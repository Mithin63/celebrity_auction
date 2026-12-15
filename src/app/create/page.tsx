"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Check, Crown, Film, PlusCircle, Sparkles, Upload } from "lucide-react";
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
import { applyAuctionModePreset, TEAM_LOGO_OPTIONS } from "@/lib/auction-utils";

const BUDGET_PRESETS = [100, 200, 300, 500, 750, 1000];

export default function CreateRoomPage() {
  const router = useRouter();
  const { createRoom } = useAuction();

  const [roomName, setRoomName] = useState("Grand Indian Cinema Auction");
  const [hostName, setHostName] = useState("Studio Boss");
  const [teamName, setTeamName] = useState("Royal Reel Kings");
  const [teamLogo, setTeamLogo] = useState("👑");
  const [movieTitle, setMovieTitle] = useState("Pan-India Magnum Opus");
  const [isSinglePlayerDemo, setIsSinglePlayerDemo] = useState(false);

  const [useCustomBudget, setUseCustomBudget] = useState(false);
  const [customBudget, setCustomBudget] = useState(400);

  const [settings, setSettings] = useState<AuctionSettings>({
    ...DEFAULT_AUCTION_SETTINGS,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleModeChange = (mode: AuctionMode) => {
    setSettings((prev) => applyAuctionModePreset(mode, prev));
  };

  const toggleIndustry = (ind: (typeof FILM_INDUSTRIES)[number]) => {
    setSettings((prev) => {
      const exists = prev.industries.includes(ind);
      const next = exists
        ? prev.industries.filter((x) => x !== ind)
        : [...prev.industries, ind];
      return {
        ...prev,
        mode: "Custom Category Auction",
        industries: next.length ? next : [ind],
      };
    });
  };

  const toggleCategory = (cat: (typeof AUCTION_CATEGORIES)[number]) => {
    setSettings((prev) => {
      const exists = prev.categories.includes(cat);
      const next = exists
        ? prev.categories.filter((x) => x !== cat)
        : [...prev.categories, cat];
      return {
        ...prev,
        mode: "Custom Category Auction",
        categories: next.length ? next : [cat],
      };
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setTeamLogo(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const finalSettings: AuctionSettings = {
      ...settings,
      startingBudgetCr: useCustomBudget
        ? Math.max(50, Number(customBudget) || 300)
        : settings.startingBudgetCr,
    };

    const res = await createRoom({
      roomName,
      hostName,
      teamName,
      teamLogo,
      movieTitle,
      settings: finalSettings,
      isSinglePlayerDemo,
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Could not create room");
      return;
    }
    router.push(`/lobby?code=${res.code}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-amber-400 font-semibold">
          <Crown className="h-3.5 w-3.5" /> Host Control Setup
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
          Create Auction Room
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Configure your virtual purse, auction mode, countdown speed, and invite
          2–20 friends or test immediately with AI studio rivals.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Player & Room Identity */}
        <div className="glass-card rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-amber-200 flex items-center gap-2">
            <Film className="h-5 w-5 text-amber-400" /> Studio &amp; Room Identity
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Auction Room Name</span>
              <input
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Your Host Name</span>
              <input
                required
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Your Team / Franchise Name</span>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Dream Movie Title</span>
              <input
                value={movieTitle}
                onChange={(e) => setMovieTitle(e.target.value)}
                placeholder="e.g. Kalki Universe 2"
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
              />
            </label>
          </div>

          {/* Team Logo Picker + Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-300 font-medium">
                Team Logo (Pick Icon or Upload Custom Logo)
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs text-amber-300 cursor-pointer hover:underline">
                <Upload className="h-3.5 w-3.5" />
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {TEAM_LOGO_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setTeamLogo(opt.symbol)}
                  className={`h-11 w-11 rounded-xl border text-xl flex items-center justify-center transition ${
                    teamLogo === opt.symbol
                      ? "border-amber-400 bg-amber-500/20 scale-105"
                      : "border-zinc-700 bg-black/40 hover:border-zinc-500"
                  }`}
                  title={opt.label}
                >
                  {opt.symbol}
                </button>
              ))}
              {teamLogo.startsWith("data:") && (
                <img
                  src={teamLogo}
                  alt="Custom Logo"
                  className="h-11 w-11 rounded-xl object-cover border-2 border-amber-400"
                />
              )}
            </div>
          </div>

          {/* AI Demo Toggle */}
          <label className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-950/20 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={isSinglePlayerDemo}
              onChange={(e) => setIsSinglePlayerDemo(e.target.checked)}
              className="mt-1 accent-amber-400 h-4 w-4"
            />
            <div>
              <div className="font-semibold text-sm text-white flex items-center gap-1.5">
                <Bot className="h-4 w-4 text-red-400" />
                Enable Single-Player Demo Mode (Add 4 AI Opponents)
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Auto-fills 4 intelligent AI studio owners who bid competitively in
                real time so you can play solo or test the arena immediately.
              </p>
            </div>
          </label>
        </div>

        {/* Budget & Timer */}
        <div className="glass-card rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-amber-200">
            Purse Budget &amp; Bidding Pace
          </h2>

          <div className="space-y-2">
            <span className="text-sm text-zinc-300 font-medium block">
              Equal Starting Virtual Budget per Player (Not Real Money)
            </span>
            <div className="flex flex-wrap gap-2">
              {BUDGET_PRESETS.map((amt) => {
                const selected =
                  !useCustomBudget && settings.startingBudgetCr === amt;
                return (
                  <button
                    type="button"
                    key={amt}
                    onClick={() => {
                      setUseCustomBudget(false);
                      setSettings((s) => ({ ...s, startingBudgetCr: amt }));
                    }}
                    className={`px-4 py-2 rounded-xl border text-sm font-mono font-bold transition ${
                      selected
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-zinc-700 bg-black/40 text-zinc-300 hover:border-zinc-500"
                    }`}
                  >
                    ₹{amt.toLocaleString("en-IN")} Cr
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setUseCustomBudget(true)}
                className={`px-4 py-2 rounded-xl border text-sm font-semibold transition ${
                  useCustomBudget
                    ? "border-amber-400 bg-amber-500/20 text-amber-200"
                    : "border-zinc-700 bg-black/40 text-zinc-300"
                }`}
              >
                Custom Budget
              </button>
            </div>

            {useCustomBudget && (
              <div className="pt-2 flex items-center gap-3">
                <input
                  type="number"
                  min={50}
                  max={10000}
                  value={customBudget}
                  onChange={(e) => setCustomBudget(Number(e.target.value))}
                  className="w-40 rounded-xl bg-black/50 border border-amber-400/50 px-3.5 py-2 text-white font-mono"
                />
                <span className="text-xs text-zinc-400">₹ Crores (50 – 10,000)</span>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <span className="text-sm text-zinc-300 font-medium block">
                Countdown Timer
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {([5, 10, 15, 20, 30] as const).map((sec) => (
                  <button
                    type="button"
                    key={sec}
                    onClick={() =>
                      setSettings((s) => ({ ...s, countdownSeconds: sec }))
                    }
                    className={`py-2 rounded-xl border text-xs font-mono font-bold ${
                      settings.countdownSeconds === sec
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-zinc-700 bg-black/40 text-zinc-400"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-sm text-zinc-300 font-medium block">
                Default Bid Increment
              </span>
              <div className="grid grid-cols-4 gap-2">
                {([1, 2, 5, 10] as const).map((inc) => (
                  <button
                    type="button"
                    key={inc}
                    onClick={() =>
                      setSettings((s) => ({ ...s, defaultIncrementCr: inc }))
                    }
                    className={`py-2 rounded-xl border text-xs font-mono font-bold ${
                      settings.defaultIncrementCr === inc
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-zinc-700 bg-black/40 text-zinc-400"
                    }`}
                  >
                    +₹{inc}
                  </button>
                ))}
              </div>
            </div>

            <label className="space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Winning Mode</span>
              <select
                value={settings.winningMode}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    winningMode: e.target.value as AuctionSettings["winningMode"],
                  }))
                }
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-sm text-white"
              >
                {WINNING_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            <label className="space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Max Players (2–20)</span>
              <input
                type="number"
                min={2}
                max={20}
                value={settings.maxPlayers}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    maxPlayers: Math.min(20, Math.max(2, Number(e.target.value))),
                  }))
                }
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-white font-mono"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Auction Pool Size (Lots)</span>
              <input
                type="number"
                min={5}
                max={500}
                value={settings.maxLots}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    maxLots: Math.min(500, Math.max(5, Number(e.target.value))),
                  }))
                }
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-white font-mono"
              />
            </label>

            <label className="flex items-center gap-2.5 pt-6 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allowSpectators}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, allowSpectators: e.target.checked }))
                }
                className="accent-amber-400 h-4 w-4"
              />
              Allow Spectator Mode
            </label>
          </div>
        </div>

        {/* Auction Modes & Category Filters */}
        <div className="glass-card rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-amber-200 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" /> Auction Mode, Industries &amp; Categories
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {AUCTION_MODES.map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => handleModeChange(m)}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition ${
                  settings.mode === m
                    ? "border-amber-400 bg-amber-500/20 text-amber-200"
                    : "border-zinc-800 bg-black/40 text-zinc-400 hover:border-zinc-600"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
              Selected Film Industries
            </span>
            <div className="flex flex-wrap gap-2">
              {FILM_INDUSTRIES.map((ind) => {
                const active = settings.industries.includes(ind);
                return (
                  <button
                    type="button"
                    key={ind}
                    onClick={() => toggleIndustry(ind)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition ${
                      active
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-zinc-700 bg-black/40 text-zinc-400"
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {ind}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
              Selected Celebrity Categories
            </span>
            <div className="flex flex-wrap gap-2">
              {AUCTION_CATEGORIES.map((cat) => {
                const active = settings.categories.includes(cat);
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition ${
                      active
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-zinc-700 bg-black/40 text-zinc-400"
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

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="gold-button inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm"
          >
            <PlusCircle className="h-4 w-4" />
            {submitting ? "Creating Room..." : "Create Private Auction Room"}
          </button>
        </div>
      </form>
    </div>
  );
}
