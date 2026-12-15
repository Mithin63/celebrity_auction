import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { deleteMovie, getMovieById, upsertMovie } from "@/lib/db/sqlite-store";

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await ctx.params;
    const existing = getMovieById(id);
    if (!existing) {
      return NextResponse.json({ error: "Movie not found" }, { status: 404 });
    }
    const patch = await req.json();
    const updated = upsertMovie({
      ...existing,
      ...patch,
      id,
      lastUpdated: patch.lastUpdated || "2026-12-15",
    });
    return NextResponse.json({ ok: true, movie: updated });
  } catch (err) {
    console.error("PATCH /api/movies/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update movie" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await ctx.params;
    const deleted = deleteMovie(id);
    if (!deleted) {
      return NextResponse.json({ error: "Movie not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/movies/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete movie" },
      { status: 500 }
    );
  }
}
