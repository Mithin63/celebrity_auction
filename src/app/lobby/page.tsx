"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Crown,
  Eye,
  Gavel,
  Play,
  Settings,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { formatCr } from "@/lib/auction-utils";

function TeamLogoDisplay({ logo }: { logo: string }) {
  if (logo.startsWith("data:") || logo.startsWith("http")) {
    return (
      <img
        src={logo}
        alt="Team Logo"
        className="h-10 w-10 rounded-xl object-cover border border-amber-400/40"
      />
    );
  }
  return (
    <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-xl">
      {logo || "🎬"}
    </div>
  );
}

function LobbyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    room,
    roomCode,
    currentPlayer,
    isHost,
    loadRoom,
    updateProfile,
    controlRoom,
    removePlayer,
    leaveRoom,
  } = useAuction();

  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const qCode = searchParams.get("code");
    if (qCode && qCode.toUpperCase() !== roomCode) {
      loadRoom(qCode);
    }
  }, [searchParams, roomCode, loadRoom]);

  useEffect(() => {
    if (room && (room.status === "live" || room.status === "unsold_round")) {
      // Soft notice or let user click into Arena
    }
  }, [room]);

  if (!room) {
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
        <Users className="h-10 w-10 text-amber-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          No Active Auction Lobby
        </h1>
        <p className="text-sm text-zinc-400">
          Create a new private auction room or join an existing one with a room
          code.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/create" className="gold-button rounded-xl px-5 py-2.5 text-sm">
            Create Room
          </Link>
          <Link
            href="/join"
            className="rounded-xl border border-amber-400/40 px-5 py-2.5 text-sm text-amber-200"
          >
            Join Room
          </Link>
        </div>
      </div>
    );
  }

  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/join?code=${room.code}`
      : `/join?code=${room.code}`;

  const copyInvite = () => {
    navigator.clipboard?.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activePlayers = room.players.filter((p) => !p.isSpectator);
  const spectators = room.players.filter((p) => p.isSpectator);

  const handleStart = async () => {
    setError(null);
    setStarting(true);
    const res = await controlRoom("start");
    setStarting(false);
    if (!res.ok) {
      setError(res.error || "Could not start auction");
      return;
    }
    router.push("/arena");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Lobby Header */}
      <div className="glass-card rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400 font-semibold">
            <span>Multiplayer Auction Lobby</span>
            <span className="px-2 py-0.5 rounded-full bg-white/10 text-zinc-200">
              {room.status}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {room.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300 pt-1">
            <span>Mode: <strong className="text-amber-300">{room.settings.mode}</strong></span>
            <span>•</span>
            <span>Budget: <strong className="text-emerald-300">{formatCr(room.settings.startingBudgetCr)}</strong></span>
            <span>•</span>
            <span>Timer: <strong>{room.settings.countdownSeconds}s</strong></span>
            <span>•</span>
            <span>Lots: <strong>{room.lotQueue.length}</strong></span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="rounded-2xl bg-black/60 border border-amber-400/40 px-4 py-2.5 text-center">
            <div className="text-[10px] uppercase tracking-widest text-zinc-400">
              Room Code
            </div>
            <div className="font-mono text-2xl font-extrabold tracking-widest text-amber-300">
              {room.code}
            </div>
          </div>

          <button
            onClick={copyInvite}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Copied Link!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" /> Copy Invite Link
              </>
            )}
          </button>
        </div>
      </div>

      {/* Shareable URL bar */}
      <div className="glass-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs">
        <span className="text-zinc-400 truncate font-mono">{inviteUrl}</span>
        <button
          onClick={copyInvite}
          className="inline-flex items-center gap-1 text-amber-300 hover:underline shrink-0"
        >
          <Copy className="h-3.5 w-3.5" /> Copy
        </button>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {currentPlayer && !currentPlayer.isSpectator && (
            <button
              onClick={() => updateProfile({ isReady: !currentPlayer.isReady })}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold border transition ${
                currentPlayer.isReady
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                  : "border-amber-400/40 bg-amber-500/10 text-amber-200"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {currentPlayer.isReady ? "Ready for Auction" : "Mark Ready"}
            </button>
          )}

          {isHost && (
            <Link
              href="/settings"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-black/40 px-4 py-2.5 text-sm text-zinc-200 hover:border-amber-400/40"
            >
              <Settings className="h-4 w-4 text-amber-400" /> Auction Settings
            </Link>
          )}

          {!currentPlayer && (
            <Link
              href={`/join?code=${room.code}`}
              className="gold-button rounded-xl px-4 py-2.5 text-sm"
            >
              Join This Room
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {room.status === "lobby" ? (
            isHost && (
              <button
                onClick={handleStart}
                disabled={starting || activePlayers.length < 2}
                className="gold-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
              >
                <Play className="h-4 w-4" />
                {starting ? "Starting..." : "Start Live Auction"}
              </button>
            )
          ) : (
            <Link
              href="/arena"
              className="gold-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
            >
              <Gavel className="h-4 w-4" /> Enter Live Auction Arena
            </Link>
          )}

          <button
            onClick={() => {
              leaveRoom();
              router.push("/");
            }}
            className="rounded-xl border border-red-500/30 px-4 py-2.5 text-xs text-red-300 hover:bg-red-500/10"
          >
            Leave Room
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {activePlayers.length < 2 && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          Waiting for at least <strong>2 players</strong> to join before starting.
          Share Room Code <strong>{room.code}</strong> with a friend (or open a
          second browser tab to test multiplayer!).
        </div>
      )}

      {/* Players Roster */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-amber-200 flex items-center gap-2">
            <Users className="h-5 w-5 text-amber-400" />
            Franchise Roster ({activePlayers.length} / {room.settings.maxPlayers})
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {activePlayers.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-white/10 bg-black/45 p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <TeamLogoDisplay logo={p.teamLogo} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-white truncate">
                      {p.teamName}
                    </span>
                    {p.isHost && (
                      <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    )}
                    {p.isAi && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300">
                        AI
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-zinc-400 truncate">
                    {p.name} • Movie: <span className="text-zinc-300">{p.movieTitle}</span>
                  </div>
                  <div className="text-[11px] font-mono text-emerald-300 mt-0.5">
                    Purse: {formatCr(p.remainingBudgetCr)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                    p.isReady
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {p.isReady ? "Ready" : "Waiting"}
                </span>

                {isHost && !p.isHost && (
                  <button
                    onClick={() => removePlayer(p.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10"
                    title="Remove player"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {spectators.length > 0 && (
          <div className="pt-4 border-t border-white/10">
            <h3 className="text-xs uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5 mb-2">
              <Eye className="h-3.5 w-3.5" /> Spectators ({spectators.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {spectators.map((s) => (
                <span
                  key={s.id}
                  className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300"
                >
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LobbyPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-zinc-400">Loading lobby...</div>}>
      <LobbyContent />
    </Suspense>
  );
}
