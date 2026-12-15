import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import {
  deleteCelebrity,
  getCelebrityMap,
  upsertCelebrity,
} from "@/lib/db/sqlite-store";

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
    const map = getCelebrityMap(true);
    const existing = map[id];
    if (!existing) {
      return NextResponse.json(
        { error: "Celebrity not found" },
        { status: 404 }
      );
    }

    const patch = await req.json();
    const updated = upsertCelebrity({
      ...existing,
      ...patch,
      id,
      highestCollectionCr:
        patch.highestCollectionCr !== undefined
          ? Math.max(0, Number(patch.highestCollectionCr))
          : existing.highestCollectionCr,
      basePriceCr:
        patch.basePriceCr !== undefined
          ? Math.max(1, Number(patch.basePriceCr))
          : existing.basePriceCr,
      movieYear:
        patch.movieYear !== undefined
          ? Number(patch.movieYear)
          : existing.movieYear,
      lastUpdated: "2026-12-15",
    });

    return NextResponse.json({ ok: true, celebrity: updated });
  } catch (err) {
    console.error("PATCH /api/celebrities/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update celebrity" },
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
    const deleted = deleteCelebrity(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Celebrity not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/celebrities/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete celebrity" },
      { status: 500 }
    );
  }
}
