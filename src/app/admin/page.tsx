"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Papa from "papaparse";
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Film,
  Lock,
  LogOut,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  SkipForward,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuction } from "@/context/AuctionContext";
import { computeLeaderboard, formatCr } from "@/lib/auction-utils";
import {
  AUCTION_CATEGORIES,
  Celebrity,
  CelebrityCategory,
  FILM_INDUSTRIES,
  FilmIndustry,
  MovieFinancial,
  MovieVerdict,
} from "@/types/auction";

const EMPTY_CELEB: Partial<Celebrity> = {
  name: "",
  category: "Male Actors (Heroes)",
  industry: "Tollywood",
  highestMovie: "",
  highestCollectionCr: 100,
  movieYear: 2026,
  basePriceCr: 10,
  photoUrl: "",
  boxOfficeSource: "Sacnilk / Wikipedia",
  isDisputedOrEstimated: false,
  boxOfficeNote: "",
  tagline: "",
  popularMovies: [],
  careerInfo: "",
  isActive: true,
};

const EMPTY_MOVIE: Partial<MovieFinancial> = {
  movieName: "",
  releaseYear: 2026,
  industry: "Tollywood",
  productionBudgetCr: 150,
  worldwideGrossCr: 300,
  indiaNetCr: 200,
  indiaGrossCr: 240,
  overseasGrossCr: 60,
  verdict: "Hit",
  source: "Sacnilk / Wikipedia",
  lastUpdated: "2026-12-15",
  isEstimatedOrDisputed: false,
  isProvisional: false,
  financialNote: "",
  leadCast: [],
  director: "",
};

const VERDICTS: MovieVerdict[] = [
  "All-Time Blockbuster",
  "Blockbuster",
  "Super Hit",
  "Hit",
  "Average",
  "Flop",
  "Provisional / Running",
];

export default function AdminDashboardPage() {
  const {
    celebrities,
    celebrityMap,
    refreshCelebrities,
    movies,
    refreshMovies,
    room,
    controlRoom,
    removePlayer,
    updateSettings,
    createRoom,
    loadRoom,
  } = useAuction();

  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<
    "celebs" | "movies" | "import" | "room" | "history"
  >("celebs");
  const [adminCelebs, setAdminCelebs] = useState<Celebrity[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<string>("All");
  const [editing, setEditing] = useState<Partial<Celebrity> | null>(null);
  const [popularMoviesText, setPopularMoviesText] = useState("");

  const [movieSearch, setMovieSearch] = useState("");
  const [editingMovie, setEditingMovie] =
    useState<Partial<MovieFinancial> | null>(null);
  const [leadCastText, setLeadCastText] = useState("");

  const [newRoomName, setNewRoomName] = useState("Admin Championship Auction");
  const [newRoomBudget, setNewRoomBudget] = useState(300);
  const [newRoomTimer, setNewRoomTimer] = useState<5 | 10 | 15 | 20 | 30>(5);
  const [recentRooms, setRecentRooms] = useState<
    {
      code: string;
      name: string;
      status: string;
      playerCount: number;
      mode: string;
      countdownSeconds: number;
    }[]
  >([]);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAdminCelebs = useCallback(async () => {
    const res = await fetch("/api/celebrities?includeInactive=true", {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setAdminCelebs(data.celebrities || []);
    }
  }, []);

  const loadRoomsList = useCallback(async () => {
    const res = await fetch("/api/rooms", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setRecentRooms(d.rooms || []);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setAuthorized(Boolean(d.authorized));
        if (d.authorized) {
          loadAdminCelebs();
          loadRoomsList();
        }
      })
      .catch(() => setAuthorized(false));
  }, [loadAdminCelebs, loadRoomsList]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok || !data.authorized) {
      setAuthError(data.error || "Invalid passcode");
      return;
    }
    setAuthorized(true);
    setPasscode("");
    loadAdminCelebs();
    loadRoomsList();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthorized(false);
  };

  const displayCelebs = adminCelebs.length > 0 ? adminCelebs : celebrities;

  const filteredCelebs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return displayCelebs
      .filter((c) => {
        if (catFilter !== "All" && c.category !== catFilter) return false;
        if (
          q &&
          !c.name.toLowerCase().includes(q) &&
          !c.highestMovie.toLowerCase().includes(q) &&
          !c.industry.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .slice(0, 80);
  }, [displayCelebs, search, catFilter]);

  const filteredMovies = useMemo(() => {
    const q = movieSearch.trim().toLowerCase();
    return movies.filter(
      (m) =>
        !q ||
        m.movieName.toLowerCase().includes(q) ||
        m.industry.toLowerCase().includes(q) ||
        (m.director || "").toLowerCase().includes(q)
    );
  }, [movies, movieSearch]);

  const roomResults = useMemo(() => {
    if (!room) return [];
    return computeLeaderboard(room, celebrityMap);
  }, [room, celebrityMap]);

  if (authorized === null) {
    return (
      <div className="max-w-md mx-auto glass-card rounded-3xl p-8 text-center text-zinc-400">
        Verifying admin session...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="max-w-md mx-auto glass-card rounded-3xl p-7 space-y-5 border border-amber-400/35">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-red-500/15 border border-red-400/35 flex items-center justify-center text-red-300">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold gold-gradient-text">
              Admin Authorization
            </h1>
            <p className="text-xs text-zinc-400">
              Sign in to manage celebrities, 2026 box office records, and live rooms.
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <label className="block space-y-1.5 text-sm">
            <span className="text-zinc-300 font-medium">Admin Passcode</span>
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode"
              className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
            />
          </label>

          <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200">
            Default demo passcode: <code className="font-mono font-bold">CINEADMIN2026</code>
          </div>

          {authError && (
            <div className="rounded-xl bg-red-950/40 border border-red-500/40 px-3 py-2 text-xs text-red-200">
              {authError}
            </div>
          )}

          <button type="submit" className="gold-button w-full rounded-xl py-3 text-sm">
            Unlock Admin Dashboard
          </button>
        </form>
      </div>
    );
  }

  const openEditCeleb = (celeb: Partial<Celebrity>) => {
    setEditing({ ...celeb });
    setPopularMoviesText((celeb.popularMovies || []).join(", "));
  };

  const handleSaveCelebrity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name || !editing?.highestMovie) return;
    setStatusMsg(null);

    const payload: Partial<Celebrity> = {
      ...editing,
      popularMovies: popularMoviesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const method = editing.id ? "PATCH" : "POST";
    const url = editing.id
      ? `/api/celebrities/${editing.id}`
      : "/api/celebrities";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await Promise.all([refreshCelebrities(), loadAdminCelebs()]);
      setEditing(null);
      setStatusMsg("Celebrity profile saved persistently!");
    } else {
      const err = await res.json().catch(() => ({}));
      setStatusMsg(err.error || "Error saving celebrity record.");
    }
  };

  const handleToggleActive = async (c: Celebrity) => {
    const nextActive = c.isActive === false;
    const res = await fetch(`/api/celebrities/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    if (res.ok) {
      await Promise.all([refreshCelebrities(), loadAdminCelebs()]);
      setStatusMsg(
        `${c.name} ${nextActive ? "reactivated" : "deactivated"} in catalog.`
      );
    }
  };

  const handleDeleteCelebrity = async (id: string) => {
    const res = await fetch(`/api/celebrities/${id}`, { method: "DELETE" });
    if (res.ok) {
      await Promise.all([refreshCelebrities(), loadAdminCelebs()]);
      setStatusMsg("Celebrity permanently removed from database.");
    }
  };

  const openEditMovie = (m: Partial<MovieFinancial>) => {
    setEditingMovie({ ...m });
    setLeadCastText((m.leadCast || []).join(", "));
  };

  const handleSaveMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMovie?.movieName) return;
    setStatusMsg(null);

    const payload: Partial<MovieFinancial> = {
      ...editingMovie,
      leadCast: leadCastText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const method = editingMovie.id ? "PATCH" : "POST";
    const url = editingMovie.id
      ? `/api/movies/${editingMovie.id}`
      : "/api/movies";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await Promise.all([refreshMovies(), refreshCelebrities(), loadAdminCelebs()]);
      setEditingMovie(null);
      setStatusMsg("Movie financials updated & synced to celebrity profiles!");
    } else {
      const err = await res.json().catch(() => ({}));
      setStatusMsg(err.error || "Error saving movie financials.");
    }
  };

  const handleDeleteMovie = async (id: string) => {
    const res = await fetch(`/api/movies/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshMovies();
      setStatusMsg("Movie record deleted.");
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setEditing({ ...editing, photoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBulkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();

    let records: Partial<Celebrity>[] = [];
    if (file.name.endsWith(".json")) {
      const parsed = JSON.parse(text);
      records = Array.isArray(parsed) ? parsed : parsed.celebrities || [];
    } else {
      const parsed = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
      });
      records = parsed.data.map((row) => ({
        id: row.id || undefined,
        name: row.name,
        category: (row.category as CelebrityCategory) || "Supporting Actors",
        industry: (row.industry as FilmIndustry) || "Bollywood",
        highestMovie: row.highestMovie || row.movie || "Untitled",
        highestCollectionCr: Number(
          row.highestCollectionCr || row.collectionCr || 0
        ),
        movieYear: Number(row.movieYear || row.year || 2024),
        basePriceCr: Number(row.basePriceCr || row.basePrice || 5),
        photoUrl: row.photoUrl || "",
        boxOfficeSource: row.boxOfficeSource || "CSV Import",
        isDisputedOrEstimated:
          String(row.isDisputedOrEstimated).toLowerCase() === "true",
        boxOfficeNote: row.boxOfficeNote || undefined,
        tagline: row.tagline || undefined,
      }));
    }

    if (records.length === 0) {
      setStatusMsg("No valid records found in file.");
      return;
    }

    const res = await fetch("/api/celebrities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ celebrities: records }),
    });
    const data = await res.json();
    if (res.ok) {
      await Promise.all([refreshCelebrities(), loadAdminCelebs()]);
      setStatusMsg(`Successfully imported ${data.imported} celebrities!`);
    } else {
      setStatusMsg(data.error || "Import failed.");
    }
  };

  const handleAdminCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createRoom({
      roomName: newRoomName,
      hostName: "Admin Organizer",
      teamName: "Organizer Studio",
      teamLogo: "👑",
      isSinglePlayerDemo: true,
      settings: {
        startingBudgetCr: newRoomBudget,
        countdownSeconds: newRoomTimer,
      },
    });
    if (res.ok) {
      await loadRoomsList();
      setStatusMsg(
        `Created room ${res.code} with ${newRoomTimer}s timer and ₹${newRoomBudget} Cr budget!`
      );
    } else {
      setStatusMsg(res.error || "Failed to create room");
    }
  };

  const exportAllCelebritiesJson = () => {
    const blob = new Blob([JSON.stringify(displayCelebs, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cine-auction-celebrities.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportRoomResults = () => {
    if (!room) return;
    const blob = new Blob([JSON.stringify(room, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cine-auction-room-${room.code}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-red-400 font-semibold">
            <Shield className="h-3.5 w-3.5" /> Authenticated Admin Control Center
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
            Admin Dashboard
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Add/edit Heroes, Heroines &amp; Directors, manage 2026 movie budgets
            &amp; box office figures, and monitor live auctions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["celebs", `Profiles (${displayCelebs.length})`],
              ["movies", `2026 Movies (${movies.length})`],
              ["import", "CSV / JSON Import"],
              ["room", "Auctions & Results"],
              ["history", "Users & Bids"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
                tab === id
                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                  : "border-zinc-700 bg-black/40 text-zinc-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-500/30 text-xs text-red-300 hover:bg-red-500/10"
            title="Lock Admin Session"
          >
            <LogOut className="h-3.5 w-3.5" /> Lock
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-sm text-amber-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* TAB 1: Celebrities CRUD */}
      {tab === "celebs" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, movie, industry..."
                className="w-full sm:w-64 rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2 text-sm text-white"
              />
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="rounded-xl bg-black/50 border border-zinc-700 px-3 py-2 text-xs text-white"
              >
                <option value="All">All Categories</option>
                {AUCTION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={exportAllCelebritiesJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2 text-xs text-zinc-200 hover:border-amber-400"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON
              </button>
              <button
                onClick={() =>
                  openEditCeleb({
                    ...EMPTY_CELEB,
                    category: "Male Actors (Heroes)",
                  })
                }
                className="gold-button inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Hero
              </button>
              <button
                onClick={() =>
                  openEditCeleb({
                    ...EMPTY_CELEB,
                    category: "Female Actors (Heroines)",
                  })
                }
                className="gold-button inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Heroine
              </button>
              <button
                onClick={() =>
                  openEditCeleb({
                    ...EMPTY_CELEB,
                    category: "Directors",
                  })
                }
                className="gold-button inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Director
              </button>
            </div>
          </div>

          {editing && (
            <form
              onSubmit={handleSaveCelebrity}
              className="glass-card rounded-3xl p-6 space-y-4 border border-amber-400/40"
            >
              <h2 className="font-display text-lg font-bold text-amber-200">
                {editing.id
                  ? `Edit Profile: ${editing.name}`
                  : `Add New ${editing.category}`}
              </h2>
              <div className="grid sm:grid-cols-3 gap-3 text-sm">
                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Celebrity Name</span>
                  <input
                    required
                    value={editing.name || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, name: e.target.value })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Category</span>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        category: e.target.value as CelebrityCategory,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  >
                    {AUCTION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Industry</span>
                  <select
                    value={editing.industry}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        industry: e.target.value as FilmIndustry,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  >
                    {FILM_INDUSTRIES.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Highest-Grossing Movie
                  </span>
                  <input
                    required
                    value={editing.highestMovie || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, highestMovie: e.target.value })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Worldwide Collection (₹ Cr)
                  </span>
                  <input
                    type="number"
                    required
                    value={editing.highestCollectionCr ?? 0}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        highestCollectionCr: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Movie Release Year
                  </span>
                  <input
                    type="number"
                    value={editing.movieYear ?? 2026}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        movieYear: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Auction Base Price (₹ Cr)
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={editing.basePriceCr ?? 10}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        basePriceCr: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Box Office Source Reference
                  </span>
                  <input
                    value={editing.boxOfficeSource || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        boxOfficeSource: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <div className="space-y-1">
                  <span className="text-zinc-400 text-xs block">
                    Portrait URL or Upload
                  </span>
                  <div className="flex gap-2">
                    <input
                      value={editing.photoUrl || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, photoUrl: e.target.value })
                      }
                      placeholder="https://..."
                      className="flex-1 rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white text-xs"
                    />
                    <label className="inline-flex items-center px-3 py-2 rounded-xl border border-amber-400/40 text-xs text-amber-300 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-zinc-400 text-xs">
                    Popular Movies (comma-separated)
                  </span>
                  <input
                    value={popularMoviesText}
                    onChange={(e) => setPopularMoviesText(e.target.value)}
                    placeholder="e.g. RRR, Baahubali 2, Kalki 2898 AD"
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Tagline</span>
                  <input
                    value={editing.tagline || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, tagline: e.target.value })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1 sm:col-span-3">
                  <span className="text-zinc-400 text-xs">
                    Career Information &amp; Achievements
                  </span>
                  <input
                    value={editing.careerInfo || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, careerInfo: e.target.value })
                    }
                    placeholder="Awards, career milestones, notable collaborations..."
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isDisputedOrEstimated)}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        isDisputedOrEstimated: e.target.checked,
                      })
                    }
                    className="accent-amber-400"
                  />
                  Mark collection as Estimated / Disputed
                </label>
                <label className="flex items-center gap-2 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={editing.isActive !== false}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        isActive: e.target.checked,
                      })
                    }
                    className="accent-amber-400"
                  />
                  Active in Auction Catalog
                </label>
                <input
                  value={editing.boxOfficeNote || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, boxOfficeNote: e.target.value })
                  }
                  placeholder="Optional trade estimate note..."
                  className="flex-1 rounded-xl bg-black/60 border border-zinc-700 px-3 py-1.5 text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-zinc-700 text-xs text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="gold-button px-5 py-2 rounded-xl text-xs"
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-black/60 uppercase tracking-wider text-amber-300 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3">Celebrity</th>
                    <th className="px-4 py-3">Industry / Category</th>
                    <th className="px-4 py-3">Highest Movie</th>
                    <th className="px-4 py-3">Collection</th>
                    <th className="px-4 py-3">Base</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredCelebs.map((c) => (
                    <tr
                      key={c.id}
                      className={`hover:bg-white/5 ${
                        c.isActive === false ? "opacity-50" : ""
                      }`}
                    >
                      <td className="px-4 py-3 font-semibold text-white">
                        {c.name}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {c.industry} • {c.category}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {c.highestMovie} ({c.movieYear})
                      </td>
                      <td className="px-4 py-3 font-mono text-emerald-300">
                        {formatCr(c.highestCollectionCr)}
                      </td>
                      <td className="px-4 py-3 font-mono text-amber-300">
                        {formatCr(c.basePriceCr)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            c.isActive === false
                              ? "bg-zinc-800 text-zinc-400"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {c.isActive === false ? "Inactive" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <button
                          onClick={() => openEditCeleb(c)}
                          className="p-1.5 rounded-lg bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(c)}
                          className="p-1.5 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                          title={
                            c.isActive === false ? "Activate" : "Deactivate"
                          }
                        >
                          {c.isActive === false ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteCelebrity(c.id)}
                          className="p-1.5 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20"
                          title="Delete Permanently"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 2026 Movies & Box Office Financials CRUD */}
      {tab === "movies" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={movieSearch}
              onChange={(e) => setMovieSearch(e.target.value)}
              placeholder="Search movie financials..."
              className="w-full sm:w-80 rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2 text-sm text-white"
            />
            <button
              onClick={() => openEditMovie({ ...EMPTY_MOVIE })}
              className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Film className="h-4 w-4" /> + Add 2026 Movie Financial
            </button>
          </div>

          {editingMovie && (
            <form
              onSubmit={handleSaveMovie}
              className="glass-card rounded-3xl p-6 space-y-4 border border-amber-400/40"
            >
              <h2 className="font-display text-lg font-bold text-amber-200">
                {editingMovie.id
                  ? `Edit Financials: ${editingMovie.movieName}`
                  : "Add Movie Financial Record"}
              </h2>

              <div className="grid sm:grid-cols-3 gap-3 text-sm">
                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Movie Name</span>
                  <input
                    required
                    value={editingMovie.movieName || ""}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        movieName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Release Year</span>
                  <input
                    type="number"
                    value={editingMovie.releaseYear ?? 2026}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        releaseYear: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Industry</span>
                  <select
                    value={editingMovie.industry}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        industry: e.target.value as FilmIndustry,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  >
                    {FILM_INDUSTRIES.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Production Budget (₹ Cr)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={editingMovie.productionBudgetCr ?? ""}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        productionBudgetCr:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Worldwide Gross (₹ Cr)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={editingMovie.worldwideGrossCr ?? 0}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        worldwideGrossCr: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    India Net Collection (₹ Cr)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={editingMovie.indiaNetCr ?? ""}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        indiaNetCr:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    India Gross Collection (₹ Cr)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={editingMovie.indiaGrossCr ?? ""}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        indiaGrossCr:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Overseas Collection (₹ Cr)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={editingMovie.overseasGrossCr ?? ""}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        overseasGrossCr:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Verdict</span>
                  <select
                    value={editingMovie.verdict}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        verdict: e.target.value as MovieVerdict,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  >
                    {VERDICTS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Source Reference</span>
                  <input
                    required
                    value={editingMovie.source || ""}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        source: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">Director</span>
                  <input
                    value={editingMovie.director || ""}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        director: e.target.value,
                      })
                    }
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-zinc-400 text-xs">
                    Lead Cast (comma-separated)
                  </span>
                  <input
                    value={leadCastText}
                    onChange={(e) => setLeadCastText(e.target.value)}
                    className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editingMovie.isEstimatedOrDisputed)}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        isEstimatedOrDisputed: e.target.checked,
                      })
                    }
                    className="accent-amber-400"
                  />
                  Estimated / Disputed
                </label>
                <label className="flex items-center gap-2 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editingMovie.isProvisional)}
                    onChange={(e) =>
                      setEditingMovie({
                        ...editingMovie,
                        isProvisional: e.target.checked,
                      })
                    }
                    className="accent-amber-400"
                  />
                  Still Running / Provisional
                </label>
                <input
                  value={editingMovie.financialNote || ""}
                  onChange={(e) =>
                    setEditingMovie({
                      ...editingMovie,
                      financialNote: e.target.value,
                    })
                  }
                  placeholder="Optional trade notes..."
                  className="flex-1 rounded-xl bg-black/60 border border-zinc-700 px-3 py-1.5 text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMovie(null)}
                  className="px-4 py-2 rounded-xl border border-zinc-700 text-xs text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="gold-button px-5 py-2 rounded-xl text-xs"
                >
                  Save &amp; Sync Financials
                </button>
              </div>
            </form>
          )}

          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-black/60 uppercase tracking-wider text-amber-300 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3">Movie</th>
                    <th className="px-4 py-3">Industry</th>
                    <th className="px-4 py-3">Budget</th>
                    <th className="px-4 py-3">India Net</th>
                    <th className="px-4 py-3">Worldwide</th>
                    <th className="px-4 py-3">Verdict</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredMovies.map((m) => (
                    <tr key={m.id} className="hover:bg-white/5">
                      <td className="px-4 py-3 font-semibold text-white">
                        {m.movieName} ({m.releaseYear})
                      </td>
                      <td className="px-4 py-3 text-zinc-300">{m.industry}</td>
                      <td className="px-4 py-3 font-mono text-zinc-300">
                        {m.productionBudgetCr != null
                          ? formatCr(m.productionBudgetCr)
                          : "N/A"}
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-300">
                        {m.indiaNetCr != null ? formatCr(m.indiaNetCr) : "N/A"}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-300">
                        {formatCr(m.worldwideGrossCr)}
                      </td>
                      <td className="px-4 py-3 text-amber-200">{m.verdict}</td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <button
                          onClick={() => openEditMovie(m)}
                          className="p-1.5 rounded-lg bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteMovie(m.id)}
                          className="p-1.5 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Bulk CSV & JSON Import */}
      {tab === "import" && (
        <div className="glass-card rounded-3xl p-6 space-y-4 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-amber-200">
            Bulk Import Celebrities (CSV or JSON)
          </h2>
          <p className="text-sm text-zinc-400">
            Upload a <code>.csv</code> or <code>.json</code> file containing
            celebrities with fields:{" "}
            <code>
              name, category, industry, highestMovie, highestCollectionCr,
              movieYear, basePriceCr, photoUrl, boxOfficeSource,
              isDisputedOrEstimated
            </code>
            .
          </p>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-amber-400/40 rounded-2xl p-8 bg-black/40 cursor-pointer hover:border-amber-400 transition">
            <Upload className="h-8 w-8 text-amber-400 mb-2" />
            <span className="text-sm font-semibold text-white">
              Click to upload CSV or JSON file
            </span>
            <span className="text-xs text-zinc-400 mt-1">
              Matching IDs update existing entries; new entries are added
              automatically.
            </span>
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleBulkFile}
              className="hidden"
            />
          </label>
        </div>
      )}

      {/* TAB 4: Create & Manage Auctions + View Results */}
      {tab === "room" && (
        <div className="space-y-6">
          {/* Quick Admin Auction Creator */}
          <form
            onSubmit={handleAdminCreateRoom}
            className="glass-card rounded-3xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-amber-200">
              Create &amp; Launch New Auction Room
            </h2>
            <div className="grid sm:grid-cols-4 gap-3 text-sm items-end">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs text-zinc-400">Room Name</span>
                <input
                  required
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-zinc-400">Purse (₹ Cr)</span>
                <input
                  type="number"
                  min={50}
                  value={newRoomBudget}
                  onChange={(e) => setNewRoomBudget(Number(e.target.value))}
                  className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-zinc-400">Timer Duration</span>
                <select
                  value={newRoomTimer}
                  onChange={(e) =>
                    setNewRoomTimer(
                      Number(e.target.value) as 5 | 10 | 15 | 20 | 30
                    )
                  }
                  className="w-full rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-white"
                >
                  {[5, 10, 15, 20, 30].map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}s {sec === 5 ? "(Blitz)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button type="submit" className="gold-button rounded-xl px-5 py-2.5 text-xs">
              + Create &amp; Connect Room
            </button>
          </form>

          {/* Existing Rooms Switcher */}
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-amber-200">
              Stored Auction Sessions ({recentRooms.length})
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {recentRooms.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  onClick={async () => {
                    await loadRoom(r.code);
                    setStatusMsg(`Loaded room ${r.code} for monitoring.`);
                  }}
                  className={`text-left rounded-2xl border p-3.5 transition ${
                    room?.code === r.code
                      ? "border-amber-400 bg-amber-500/10"
                      : "border-white/10 bg-black/45 hover:border-amber-400/40"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-amber-300">
                      {r.code}
                    </span>
                    <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                      {r.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-white truncate mt-1">
                    {r.name}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    {r.playerCount} players • {r.countdownSeconds}s timer
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Room Management & Results */}
          {room && (
            <div className="glass-card rounded-3xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Room {room.code} — {room.name}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Status:{" "}
                    <strong className="text-amber-300">{room.status}</strong> •
                    Timer: <strong>{room.settings.countdownSeconds}s</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={exportRoomResults}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 px-4 py-2 text-xs text-amber-200"
                  >
                    <Download className="h-3.5 w-3.5" /> Export Room JSON
                  </button>
                  <Link
                    href="/results"
                    className="gold-button rounded-xl px-4 py-2 text-xs"
                  >
                    Open Full Results Screen
                  </Link>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={async () => {
                    const r = await controlRoom("pause");
                    setStatusMsg(r.ok ? "Auction paused." : r.error || "Failed");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-2 text-xs text-amber-200 hover:bg-amber-500/25"
                >
                  <Pause className="h-3.5 w-3.5" /> Pause Auction
                </button>
                <button
                  onClick={async () => {
                    const r = await controlRoom("resume");
                    setStatusMsg(r.ok ? "Auction resumed." : r.error || "Failed");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-2 text-xs text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Play className="h-3.5 w-3.5" /> Resume Auction
                </button>
                {room.currentLot && (
                  <button
                    onClick={async () => {
                      const r = await controlRoom("skip", {
                        celebrityId: room.currentLot?.celebrityId,
                      });
                      setStatusMsg(
                        r.ok ? "Celebrity skipped to Unsold pool." : r.error || "Failed"
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 border border-zinc-600 px-4 py-2 text-xs text-zinc-200 hover:bg-zinc-700"
                  >
                    <SkipForward className="h-3.5 w-3.5" /> Skip Current Lot
                  </button>
                )}
                <button
                  onClick={async () => {
                    const r = await controlRoom("restart");
                    setStatusMsg(
                      r.ok
                        ? "Auction restarted and returned to Lobby!"
                        : r.error || "Failed"
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600/20 border border-red-400/40 px-4 py-2 text-xs text-red-200 hover:bg-red-600/30"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restart Full Auction
                </button>

                <select
                  value={room.settings.defaultIncrementCr}
                  onChange={async (e) => {
                    const r = await updateSettings({
                      defaultIncrementCr: Number(e.target.value) as
                        | 1
                        | 2
                        | 5
                        | 10,
                    });
                    setStatusMsg(
                      r.ok ? "Bid increment updated!" : r.error || "Failed"
                    );
                  }}
                  className="rounded-xl bg-black/60 border border-zinc-700 px-3 py-2 text-xs text-white"
                >
                  {[1, 2, 5, 10].map((v) => (
                    <option key={v} value={v}>
                      Default Increment: ₹{v} Cr
                    </option>
                  ))}
                </select>
              </div>

              {/* Room Results Preview */}
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                  Live Standings &amp; Auction Results ({roomResults.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {roomResults.map((e) => (
                    <div
                      key={e.player.id}
                      className="flex items-center justify-between rounded-xl bg-black/45 border border-white/10 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">
                          #{e.rank} {e.player.teamName} ({e.player.name})
                        </div>
                        <div className="text-zinc-400 font-mono">
                          {e.celebrityCount} stars • Spent:{" "}
                          {formatCr(e.totalSpentCr)} • Left:{" "}
                          {formatCr(e.remainingBudgetCr)}
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-emerald-300 font-bold">
                          {formatCr(e.combinedCollectionCr)}
                        </div>
                        <div className="text-[10px] text-amber-300">
                          ROI: {e.roiScore}x
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Monitor Users & Bidding Activity */}
      {tab === "history" && (
        <div className="space-y-6">
          {room && (
            <div className="glass-card rounded-3xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-amber-200">
                Active Users in Room {room.code} ({room.players.length})
              </h2>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-black/45 border border-white/10 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {p.teamName} ({p.name})
                        {p.isSpectator ? " [Spectator]" : ""}
                        {p.isAi ? " [AI]" : ""}
                      </div>
                      <div className="text-zinc-400 font-mono">
                        Spent: {formatCr(p.spentCr)} • Left:{" "}
                        {formatCr(p.remainingBudgetCr)}
                      </div>
                    </div>
                    {!p.isHost && (
                      <button
                        onClick={async () => {
                          const r = await removePlayer(p.id);
                          setStatusMsg(
                            r.ok ? `Removed ${p.name}` : r.error || "Failed"
                          );
                        }}
                        className="text-red-400 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-amber-200">
              Bidding Activity Monitor ({room?.bids.length || 0})
            </h2>
            {!room || room.bids.length === 0 ? (
              <p className="text-sm text-zinc-400">
                No bids recorded yet in the selected room.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/60 text-amber-300 uppercase">
                    <tr>
                      <th className="px-3 py-2.5">Time</th>
                      <th className="px-3 py-2.5">Round</th>
                      <th className="px-3 py-2.5">Celebrity</th>
                      <th className="px-3 py-2.5">Team / Player</th>
                      <th className="px-3 py-2.5">Bid Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {room.bids.map((b) => (
                      <tr key={b.id}>
                        <td className="px-3 py-2.5 text-zinc-400 font-mono">
                          {new Date(b.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="px-3 py-2.5">R{b.round}</td>
                        <td className="px-3 py-2.5 font-semibold text-white">
                          {b.celebrityName}
                        </td>
                        <td className="px-3 py-2.5 text-zinc-300">
                          {b.teamName} ({b.playerName})
                        </td>
                        <td className="px-3 py-2.5 font-mono font-bold text-emerald-300">
                          {formatCr(b.amountCr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
