import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { getAllMovies, upsertMovie } from "@/lib/db/sqlite-store";
import { MovieFinancial, MovieVerdict } from "@/types/auction";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get("q") || "").trim().toLowerCase();
    const industry = sp.get("industry") || "";
    const year = sp.get("year") ? Number(sp.get("year")) : null;

    let list = getAllMovies();
    if (q) {
      list = list.filter(
        (m) =>
          m.movieName.toLowerCase().includes(q) ||
          (m.director || "").toLowerCase().includes(q) ||
          (m.leadCast || []).some((a) => a.toLowerCase().includes(q))
      );
    }
    if (industry && industry !== "All") {
      list = list.filter((m) => m.industry === industry);
    }
    if (year) {
      list = list.filter((m) => m.releaseYear === year);
    }

    return NextResponse.json({ movies: list, total: list.length });
  } catch (err) {
    console.error("GET /api/movies error:", err);
    return NextResponse.json(
      { error: "Failed to load movie financials" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 401 }
    );
  }

  try {
    const raw = (await req.json()) as Partial<MovieFinancial>;
    if (!raw.movieName || raw.worldwideGrossCr === undefined) {
      return NextResponse.json(
        { error: "Movie name and worldwide gross are required." },
        { status: 400 }
      );
    }

    const movie: MovieFinancial = {
      id:
        raw.id?.trim() ||
        `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      movieName: raw.movieName.trim(),
      releaseYear: Number(raw.releaseYear) || 2026,
      industry: raw.industry || "Tollywood",
      productionBudgetCr:
        raw.productionBudgetCr !== null && raw.productionBudgetCr !== undefined
          ? Number(raw.productionBudgetCr)
          : null,
      worldwideGrossCr: Math.max(0, Number(raw.worldwideGrossCr) || 0),
      indiaNetCr:
        raw.indiaNetCr !== null && raw.indiaNetCr !== undefined
          ? Number(raw.indiaNetCr)
          : null,
      indiaGrossCr:
        raw.indiaGrossCr !== null && raw.indiaGrossCr !== undefined
          ? Number(raw.indiaGrossCr)
          : null,
      overseasGrossCr:
        raw.overseasGrossCr !== null && raw.overseasGrossCr !== undefined
          ? Number(raw.overseasGrossCr)
          : null,
      verdict: (raw.verdict as MovieVerdict) || "Hit",
      source: (raw.source || "Admin Entry").trim(),
      lastUpdated: raw.lastUpdated || "2026-12-15",
      isEstimatedOrDisputed: Boolean(raw.isEstimatedOrDisputed),
      isProvisional: Boolean(raw.isProvisional),
      financialNote: raw.financialNote?.trim() || undefined,
      leadCast: Array.isArray(raw.leadCast) ? raw.leadCast : [],
      director: raw.director?.trim() || undefined,
    };

    const saved = upsertMovie(movie);
    return NextResponse.json({ ok: true, movie: saved });
  } catch (err) {
    console.error("POST /api/movies error:", err);
    return NextResponse.json(
      { error: "Failed to save movie record" },
      { status: 500 }
    );
  }
}
