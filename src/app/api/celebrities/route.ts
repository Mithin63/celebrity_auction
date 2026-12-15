import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import {
  bulkImportCelebrities,
  getAllCelebrities,
  upsertCelebrity,
} from "@/lib/db/sqlite-store";
import { Celebrity } from "@/types/auction";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get("q") || "").trim().toLowerCase();
    const industry = sp.get("industry") || "";
    const category = sp.get("category") || "";
    const sort = sp.get("sort") || "collection_desc";
    const includeInactive =
      sp.get("includeInactive") === "true" && isAdminAuthorized(req);

    let list = getAllCelebrities(includeInactive);

    if (q) {
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.highestMovie.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          (c.popularMovies || []).some((m) => m.toLowerCase().includes(q))
      );
    }
    if (industry && industry !== "All") {
      list = list.filter((c) => c.industry === industry);
    }
    if (category && category !== "All") {
      list = list.filter((c) => c.category === category);
    }

    switch (sort) {
      case "collection_asc":
        list.sort((a, b) => a.highestCollectionCr - b.highestCollectionCr);
        break;
      case "base_desc":
        list.sort((a, b) => b.basePriceCr - a.basePriceCr);
        break;
      case "base_asc":
        list.sort((a, b) => a.basePriceCr - b.basePriceCr);
        break;
      case "name_asc":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "collection_desc":
      default:
        list.sort((a, b) => b.highestCollectionCr - a.highestCollectionCr);
        break;
    }

    return NextResponse.json({ celebrities: list, total: list.length });
  } catch (err) {
    console.error("GET /api/celebrities error:", err);
    return NextResponse.json(
      { error: "Failed to load celebrities" },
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
    const body = await req.json();

    if (Array.isArray(body.celebrities)) {
      const normalized: Celebrity[] = body.celebrities.map(
        (raw: Partial<Celebrity>, idx: number) => ({
          id:
            raw.id?.trim() ||
            `custom-${Date.now()}-${idx}-${Math.random()
              .toString(36)
              .slice(2, 6)}`,
          name: String(raw.name || "Unnamed Artist").trim(),
          category:
            (raw.category as Celebrity["category"]) || "Supporting Actors",
          industry: (raw.industry as Celebrity["industry"]) || "Bollywood",
          highestMovie: String(raw.highestMovie || "Untitled Film").trim(),
          highestCollectionCr: Math.max(0, Number(raw.highestCollectionCr) || 0),
          movieYear: Number(raw.movieYear) || 2024,
          basePriceCr: Math.max(1, Number(raw.basePriceCr) || 5),
          photoUrl: String(raw.photoUrl || "").trim(),
          boxOfficeSource: String(raw.boxOfficeSource || "Admin Import").trim(),
          isDisputedOrEstimated: Boolean(raw.isDisputedOrEstimated),
          boxOfficeNote: raw.boxOfficeNote
            ? String(raw.boxOfficeNote)
            : undefined,
          tagline: raw.tagline ? String(raw.tagline) : undefined,
          popularMovies: Array.isArray(raw.popularMovies)
            ? raw.popularMovies
            : [String(raw.highestMovie || "Untitled Film").trim()],
          careerInfo: raw.careerInfo ? String(raw.careerInfo) : undefined,
          isActive: raw.isActive !== false,
          lastUpdated: "2026-12-15",
        })
      );
      const count = bulkImportCelebrities(normalized);
      return NextResponse.json({ ok: true, imported: count });
    }

    const raw = body as Partial<Celebrity>;
    if (!raw.name || !raw.highestMovie) {
      return NextResponse.json(
        { error: "Name and highest-grossing movie are required." },
        { status: 400 }
      );
    }

    const celeb: Celebrity = {
      id:
        raw.id?.trim() ||
        `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: raw.name.trim(),
      category: raw.category || "Male Actors (Heroes)",
      industry: raw.industry || "Tollywood",
      highestMovie: raw.highestMovie.trim(),
      highestCollectionCr: Math.max(0, Number(raw.highestCollectionCr) || 0),
      movieYear: Number(raw.movieYear) || 2024,
      basePriceCr: Math.max(1, Number(raw.basePriceCr) || 10),
      photoUrl: (raw.photoUrl || "").trim(),
      boxOfficeSource: (raw.boxOfficeSource || "Admin Entry").trim(),
      isDisputedOrEstimated: Boolean(raw.isDisputedOrEstimated),
      boxOfficeNote: raw.boxOfficeNote?.trim() || undefined,
      tagline: raw.tagline?.trim() || undefined,
      popularMovies: Array.isArray(raw.popularMovies)
        ? raw.popularMovies
        : [raw.highestMovie.trim()],
      careerInfo: raw.careerInfo?.trim() || undefined,
      isActive: raw.isActive !== false,
      productionBudgetCr: raw.productionBudgetCr,
      indiaNetCr: raw.indiaNetCr,
      indiaGrossCr: raw.indiaGrossCr,
      overseasGrossCr: raw.overseasGrossCr,
      verdict: raw.verdict,
      lastUpdated: "2026-12-15",
    };

    const saved = upsertCelebrity(celeb);
    return NextResponse.json({ ok: true, celebrity: saved });
  } catch (err) {
    console.error("POST /api/celebrities error:", err);
    return NextResponse.json(
      { error: "Failed to save celebrity" },
      { status: 500 }
    );
  }
}
