"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  Clapperboard,
  Crown,
  Database,
  Film,
  Flame,
  Home,
  Menu,
  Music,
  PlusCircle,
  Radio,
  Settings,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { formatCr } from "@/lib/auction-utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/arena", label: "Live Arena", icon: Flame },
  { href: "/heroes", label: "Heroes", icon: UserCheck },
  { href: "/heroines", label: "Heroines", icon: Sparkles },
  { href: "/directors", label: "Directors", icon: Clapperboard },
  { href: "/movies", label: "Box Office 2026", icon: BarChart3 },
  { href: "/celebrities", label: "All Stars", icon: Database },
  { href: "/lobby", label: "Lobby", icon: Radio },
  { href: "/my-team", label: "My Team", icon: Film },
  { href: "/teams", label: "All Teams", icon: Users },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/unsold", label: "Unsold", icon: XCircle },
  { href: "/results", label: "Results", icon: Award },
  { href: "/settings", label: "Settings", icon: SlidersHorizontal },
  { href: "/admin", label: "Admin", icon: Shield },
  { href: "/rules", label: "Rules", icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    room,
    currentPlayer,
    connectionStatus,
    soundEnabled,
    musicEnabled,
    toggleSound,
    toggleMusic,
  } = useAuction();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col cinema-spotlight">
      {/* Top Broadcast Header */}
      <header className="sticky top-0 z-40 border-b border-amber-500/20 bg-zinc-950/90 backdrop-blur-xl">
        <div className="mx-auto max-w-[1440px] px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400 via-yellow-500 to-red-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Crown className="h-5 w-5 text-zinc-950" />
              </div>
              <div>
                <span className="font-display text-base sm:text-lg font-bold tracking-wider gold-gradient-text block leading-none">
                  CINE AUCTION
                </span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 hidden sm:block">
                  Build Your Dream Cinema Team
                </span>
              </div>
            </Link>
          </div>

          {/* Primary Desktop Nav */}
          <nav className="hidden xl:flex items-center gap-0.5">
            {NAV_ITEMS.slice(0, 11).map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                      : "text-zinc-300 hover:text-amber-200 hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/settings"
              className={`p-2 rounded-lg text-xs ${
                pathname === "/settings"
                  ? "bg-amber-500/20 text-amber-300"
                  : "text-zinc-400 hover:text-amber-200"
              }`}
              title="Auction Settings"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <Link
              href="/admin"
              className={`p-2 rounded-lg text-xs ${
                pathname === "/admin"
                  ? "bg-red-500/20 text-red-300"
                  : "text-zinc-400 hover:text-amber-200"
              }`}
              title="Admin Dashboard"
            >
              <Shield className="h-4 w-4" />
            </Link>
            <Link
              href="/rules"
              className={`p-2 rounded-lg text-xs ${
                pathname === "/rules"
                  ? "bg-amber-500/20 text-amber-300"
                  : "text-zinc-400 hover:text-amber-200"
              }`}
              title="Game Rules"
            >
              <BookOpen className="h-4 w-4" />
            </Link>
          </nav>

          {/* Right Status + Audio Controls */}
          <div className="flex items-center gap-2">
            {room ? (
              <Link
                href={room.status === "lobby" ? "/lobby" : "/arena"}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/35 text-xs"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connectionStatus === "live"
                      ? "bg-emerald-400 animate-pulse"
                      : "bg-amber-400"
                  }`}
                />
                <span className="font-mono font-bold text-amber-300">
                  {room.code}
                </span>
                {currentPlayer && !currentPlayer.isSpectator && (
                  <span className="text-zinc-300 border-l border-zinc-700 pl-2">
                    Purse:{" "}
                    <strong className="text-emerald-300">
                      {formatCr(currentPlayer.remainingBudgetCr)}
                    </strong>
                  </span>
                )}
              </Link>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  href="/create"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs gold-button"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Create Room
                </Link>
                <Link
                  href="/join"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border border-amber-400/35 text-amber-200 hover:bg-amber-500/10"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Join
                </Link>
              </div>
            )}

            <button
              onClick={toggleSound}
              className={`p-2 rounded-lg border transition-colors ${
                soundEnabled
                  ? "border-amber-400/30 bg-amber-500/10 text-amber-300"
                  : "border-zinc-800 bg-zinc-900 text-zinc-500"
              }`}
              title={soundEnabled ? "Sound Effects On" : "Sound Effects Muted"}
              aria-label="Toggle Sound Effects"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={toggleMusic}
              className={`p-2 rounded-lg border transition-colors ${
                musicEnabled
                  ? "border-red-400/40 bg-red-500/15 text-red-300"
                  : "border-zinc-800 bg-zinc-900 text-zinc-500"
              }`}
              title={
                musicEnabled
                  ? "Auction Background Music On"
                  : "Auction Background Music Off"
              }
              aria-label="Toggle Background Music"
            >
              <Music className="h-4 w-4" />
            </button>

            <button
              onClick={() => setDrawerOpen(true)}
              className="xl:hidden p-2 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200"
              aria-label="Open Navigation Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm xl:hidden flex justify-end">
          <div className="w-72 bg-zinc-950 border-l border-amber-500/25 h-full p-5 overflow-y-auto flex flex-col gap-1.5">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-zinc-800">
              <span className="font-display font-bold gold-gradient-text">
                CINE AUCTION
              </span>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <Link
                href="/create"
                onClick={() => setDrawerOpen(false)}
                className="gold-button rounded-lg px-3 py-2 text-xs text-center"
              >
                + Create Room
              </Link>
              <Link
                href="/join"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg px-3 py-2 text-xs text-center border border-amber-400/35 text-amber-200"
              >
                Join Room
              </Link>
            </div>

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium ${
                    active
                      ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                      : "text-zinc-300 hover:bg-zinc-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-3 sm:px-6 py-6 pb-24 md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Quick Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-zinc-950/95 border-t border-amber-500/20 backdrop-blur-lg grid grid-cols-5 h-16">
        {[
          { href: "/arena", label: "Arena", icon: Flame },
          { href: "/heroes", label: "Heroes", icon: UserCheck },
          { href: "/heroines", label: "Heroines", icon: Sparkles },
          { href: "/directors", label: "Directors", icon: Clapperboard },
          { href: "/movies", label: "2026 BO", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] ${
                active ? "text-amber-400 font-semibold" : "text-zinc-400"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
