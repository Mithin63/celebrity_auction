"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Papa from "papaparse";
import {
  Download,
  Edit3,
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
import { formatCr } from "@/lib/auction-utils";
import {
  AUCTION_CATEGORIES,
  Celebrity,
  CelebrityCategory,
  FILM_INDUSTRIES,
  FilmIndustry,
} from "@/types/auction";

const EMPTY_CELEB: Partial<Celebrity> = {
  name: "",
  category: "Male Actors (Heroes)",
  industry: "Tollywood",
  highestMovie: "",
  highestCollectionCr: 100,
  movieYear: 2024,
  basePriceCr: 10,
  photoUrl: "",
  boxOfficeSource: "Sacnilk / Wikipedia",
  isDisputedOrEstimated: false,
  boxOfficeNote: "",
  tagline: "",
};

export default function AdminDashboardPage() {
  const {
    celebrities,
    refreshCelebrities,
    room,
    isHost,
    controlRoom,
    removePlayer,
    updateSettings,
  } = useAuction();

  const [tab, setTab] = useState<"celebs" | "import" | "room" | "history">(
    "celebs"
  );
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Partial<Celebrity> | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const filteredCelebs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return celebrities
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.highestMovie.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [celebrities, search]);

  const handleSaveCelebrity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name || !editing?.highestMovie) return;
    setStatusMsg(null);

    const method = editing.id ? "PATCH" : "POST";
    const url = editing.id
      ? `/api/celebrities/${editing.id}`
      : "/api/celebrities";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      await refreshCelebrities();
      setEditing(null);
      setStatusMsg("Celebrity record saved to database!");
    } else {
      setStatusMsg("Error saving celebrity record.");
    }
  };

  const handleDeleteCelebrity = async (id: string) => {
    const res = await fetch(`/api/celebrities/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshCelebrities();
      setStatusMsg("Celebrity removed from catalog.");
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
      await refreshCelebrities();
      setStatusMsg(`Successfully imported ${data.imported} celebrities!`);
    } else {
      setStatusMsg(data.error || "Import failed.");
    }
  };

  const exportAllCelebritiesJson = () => {
    const blob = new Blob([JSON.stringify(celebrities, null, 2)], {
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-red-400 font-semibold">
            <Shield className="h-3.5 w-3.5" /> Admin &amp; Host Control Center
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1">
            Admin Dashboard
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Manage celebrity records, box office data, CSV/JSON imports, live
            auction controls, and bidding history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["celebs", `Celebrities (${celebrities.length})`],
              ["import", "CSV / JSON Import"],
              ["room", "Host Room Controls"],
              ["history", "Bidding History"],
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
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: Celebrities CRUD */}
      {tab === "celebs" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search celebrity to edit..."
              className="w-full sm:w-80 rounded-xl bg-black/50 border border-zinc-700 px-3.5 py-2 text-sm text-white"
            />
            <div className="flex gap-2">
              <button
                onClick={exportAllCelebritiesJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3.5 py-2 text-xs text-zinc-200 hover:border-amber-400"
              >
                <Download className="h-3.5 w-3.5" /> Export Catalog JSON
              </button>
              <button
                onClick={() => setEditing({ ...EMPTY_CELEB })}
                className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
              >
                <Plus className="h-4 w-4" /> Add Celebrity
              </button>
            </div>
          </div>

          {editing && (
            <form
              onSubmit={handleSaveCelebrity}
              className="glass-card rounded-3xl p-6 space-y-4 border border-amber-400/40"
            >
              <h2 className="font-display text-lg font-bold text-amber-200">
                {editing.id ? `Edit: ${editing.name}` : "Add New Celebrity"}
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
                  <span className="text-zinc-400 text-xs">Highest-Grossing Movie</span>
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
                  <span className="text-zinc-400 text-xs">Worldwide Collection (₹ Cr)</span>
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
                  <span className="text-zinc-400 text-xs">Movie Release Year</span>
                  <input
                    type="number"
                    value={editing.movieYear ?? 2024}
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
                  <span className="text-zinc-400 text-xs">Auction Base Price (₹ Cr)</span>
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
                  <span className="text-zinc-400 text-xs">Box Office Source</span>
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
                <button type="submit" className="gold-button px-5 py-2 rounded-xl text-xs">
                  Save Celebrity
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
                    <th className="px-4 py-3">Base Price</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredCelebs.map((c) => (
                    <tr key={c.id} className="hover:bg-white/5">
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
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => setEditing(c)}
                          className="p-1.5 rounded-lg bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCelebrity(c.id)}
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

      {/* TAB 2: Bulk CSV & JSON Import */}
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

      {/* TAB 3: Host Room Controls */}
      {tab === "room" && (
        <div className="glass-card rounded-3xl p-6 space-y-5">
          {!room ? (
            <div className="text-center py-6 space-y-3">
              <p className="text-sm text-zinc-400">
                No active auction room connected.
              </p>
              <Link
                href="/create"
                className="gold-button inline-block rounded-xl px-5 py-2.5 text-sm"
              >
                Create Room
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Room {room.code} — {room.name}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Status: <strong className="text-amber-300">{room.status}</strong>{" "}
                    {!isHost && "• (Host permissions required to trigger actions)"}
                  </p>
                </div>

                <button
                  onClick={exportRoomResults}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 px-4 py-2 text-xs text-amber-200"
                >
                  <Download className="h-3.5 w-3.5" /> Export Room JSON
                </button>
              </div>

              {isHost && (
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
                      <SkipForward className="h-3.5 w-3.5" /> Skip Current Celebrity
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
              )}

              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                  Manage Players ({room.players.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {room.players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl bg-black/45 border border-white/10 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">
                          {p.teamName} ({p.name})
                        </div>
                        <div className="text-zinc-400 font-mono">
                          Spent: {formatCr(p.spentCr)} • Left:{" "}
                          {formatCr(p.remainingBudgetCr)}
                        </div>
                      </div>
                      {isHost && !p.isHost && (
                        <button
                          onClick={() => removePlayer(p.id)}
                          className="text-red-400 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: Bidding History */}
      {tab === "history" && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-amber-200">
            Room Bidding History ({room?.bids.length || 0})
          </h2>
          {!room || room.bids.length === 0 ? (
            <p className="text-sm text-zinc-400">
              No bids recorded yet in the active room.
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
      )}
    </div>
  );
}
