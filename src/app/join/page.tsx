"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, Radio, Upload, UserPlus, Users } from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { TEAM_LOGO_OPTIONS } from "@/lib/auction-utils";

interface RecentRoom {
  code: string;
  name: string;
  status: string;
  playerCount: number;
  mode: string;
}

function JoinRoomContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { joinRoom } = useAuction();

  const [code, setCode] = useState(
    () => searchParams.get("code")?.toUpperCase() || ""
  );
  const [playerName, setPlayerName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamLogo, setTeamLogo] = useState("🔥");
  const [movieTitle, setMovieTitle] = useState("");
  const [isSpectator, setIsSpectator] = useState(false);

  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/rooms", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setRecentRooms(d.rooms || []))
      .catch(() => {});
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setTeamLogo(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await joinRoom({
      code: code.trim().toUpperCase(),
      playerName: playerName.trim() || "Producer",
      teamName: teamName.trim() || "Cinema Titans",
      teamLogo,
      movieTitle: movieTitle.trim() || "Dream Project",
      isSpectator,
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Unable to join room");
      return;
    }
    router.push(`/lobby?code=${code.trim().toUpperCase()}`);
  };

  return (
    <div className="max-w-4xl mx-auto grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-amber-400 font-semibold">
            <UserPlus className="h-3.5 w-3.5" /> Enter Arena
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
            Join Auction Room
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Enter your friend&apos;s 6-character room code or join as a spectator to
            watch the live bidding war.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-card rounded-3xl p-6 space-y-4"
        >
          <label className="block space-y-1.5 text-sm">
            <span className="text-zinc-300 font-medium">Room Code</span>
            <input
              required
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. CINE84"
              className="w-full rounded-xl bg-black/60 border border-amber-400/40 px-4 py-3 text-lg font-mono font-bold tracking-widest text-amber-300 placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none uppercase"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Your Name</span>
              <input
                required
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="e.g. Arjun"
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-sm">
              <span className="text-zinc-300 font-medium">Team Name</span>
              <input
                required={!isSpectator}
                disabled={isSpectator}
                value={isSpectator ? "Spectator Lounge" : teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Tollywood Tigers"
                className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2.5 text-white disabled:opacity-50 focus:border-amber-400 focus:outline-none"
              />
            </label>
          </div>

          {!isSpectator && (
            <>
              <label className="block space-y-1.5 text-sm">
                <span className="text-zinc-300 font-medium">
                  Dream Movie Title (Optional)
                </span>
                <input
                  value={movieTitle}
                  onChange={(e) => setMovieTitle(e.target.value)}
                  placeholder="e.g. Pushpa × Vikram"
                  className="w-full rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-300 font-medium">Team Logo</span>
                  <label className="inline-flex items-center gap-1 text-xs text-amber-300 cursor-pointer hover:underline">
                    <Upload className="h-3.5 w-3.5" /> Upload Custom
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
                      className={`h-10 w-10 rounded-xl border text-lg flex items-center justify-center ${
                        teamLogo === opt.symbol
                          ? "border-amber-400 bg-amber-500/20"
                          : "border-zinc-700 bg-black/40"
                      }`}
                    >
                      {opt.symbol}
                    </button>
                  ))}
                  {teamLogo.startsWith("data:") && (
                    <img
                      src={teamLogo}
                      alt="Logo"
                      className="h-10 w-10 rounded-xl object-cover border-2 border-amber-400"
                    />
                  )}
                </div>
              </div>
            </>
          )}

          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 p-3.5 cursor-pointer text-sm">
            <input
              type="checkbox"
              checked={isSpectator}
              onChange={(e) => setIsSpectator(e.target.checked)}
              className="accent-amber-400 h-4 w-4"
            />
            <div>
              <div className="font-semibold text-white flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-amber-300" /> Join as Spectator
              </div>
              <div className="text-xs text-zinc-400">
                Watch live bidding, leaderboards, and team builds without taking a
                player slot.
              </div>
            </div>
          </label>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="gold-button w-full rounded-xl py-3.5 text-sm"
          >
            {submitting
              ? "Joining Room..."
              : isSpectator
              ? "Enter as Spectator"
              : "Join Auction Room"}
          </button>
        </form>
      </div>

      {/* Recent Active Rooms */}
      <div className="lg:col-span-5 space-y-4">
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-amber-200 flex items-center gap-2">
            <Radio className="h-4 w-4 text-emerald-400" /> Active &amp; Recent Rooms
          </h2>
          {recentRooms.length === 0 ? (
            <p className="text-xs text-zinc-400 py-4">
              No active rooms yet. Create a room to get a shareable Room Code!
            </p>
          ) : (
            <div className="space-y-2">
              {recentRooms.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => setCode(r.code)}
                  className="w-full text-left rounded-xl border border-white/10 bg-black/40 hover:border-amber-400/50 p-3 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-amber-300 text-sm">
                      {r.code}
                    </span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">
                      {r.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-white mt-0.5 truncate">
                    {r.name}
                  </div>
                  <div className="text-xs text-zinc-400 flex items-center justify-between mt-1">
                    <span>{r.mode}</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" /> {r.playerCount}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function JoinRoomPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-zinc-400">Loading room join form...</div>}>
      <JoinRoomContent />
    </Suspense>
  );
}
