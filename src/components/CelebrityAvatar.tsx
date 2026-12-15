"use client";

import React, { useState } from "react";
import { CelebrityCategory, FilmIndustry } from "@/types/auction";

const INDUSTRY_GRADIENTS: Record<FilmIndustry, string> = {
  Tollywood: "from-amber-900/80 via-yellow-950/80 to-zinc-950",
  Bollywood: "from-rose-900/80 via-red-950/80 to-zinc-950",
  Kollywood: "from-orange-900/80 via-amber-950/80 to-zinc-950",
  Mollywood: "from-emerald-900/80 via-teal-950/80 to-zinc-950",
  Sandalwood: "from-purple-900/80 via-indigo-950/80 to-zinc-950",
  Hollywood: "from-sky-900/80 via-blue-950/80 to-zinc-950",
  "Other Indian Film Industries": "from-pink-900/80 via-fuchsia-950/80 to-zinc-950",
};

const CATEGORY_GLYPH: Record<CelebrityCategory, string> = {
  "Male Actors (Heroes)": "🦸",
  "Female Actors (Heroines)": "👑",
  Directors: "🎬",
  "Music Directors": "🎵",
  "Supporting Actors": "🎭",
  Villains: "🗡️",
  Comedians: "😂",
  Cinematographers: "🎥",
  Producers: "💼",
  "Film Editors": "🎞️",
};

function getInitials(name: string): string {
  const parts = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "★";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function CelebrityAvatar({
  name,
  photoUrl,
  industry,
  category,
  className = "",
  size = "md",
}: {
  name: string;
  photoUrl?: string;
  industry: FilmIndustry;
  category: CelebrityCategory;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(photoUrl && !imgError);

  const textSize =
    size === "xl"
      ? "text-5xl"
      : size === "lg"
      ? "text-3xl"
      : size === "md"
      ? "text-xl"
      : "text-sm";

  const badgeSize =
    size === "xl"
      ? "text-lg px-3 py-1"
      : size === "lg"
      ? "text-sm px-2 py-0.5"
      : "text-xs px-1.5 py-0.5";

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${
        INDUSTRY_GRADIENTS[industry] || "from-zinc-800 to-zinc-950"
      } flex items-center justify-center select-none ${className}`}
    >
      {showImage ? (
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top transition-transform duration-500"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-3 w-full h-full relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,196,81,0.18),transparent_65%)]" />
          <span
            className={`font-display font-bold tracking-wider text-amber-200 drop-shadow relative z-10 ${textSize}`}
          >
            {getInitials(name)}
          </span>
          {size !== "sm" && (
            <span
              className={`mt-1.5 rounded-full bg-black/50 border border-amber-400/30 text-amber-300 relative z-10 ${badgeSize}`}
            >
              {CATEGORY_GLYPH[category]} {industry}
            </span>
          )}
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-amber-400/20" />
    </div>
  );
}
