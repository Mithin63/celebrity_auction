"use client";

import React from "react";
import { CategoryDirectory } from "@/components/CategoryDirectory";

export default function HeroesPage() {
  return (
    <CategoryDirectory
      category="Male Actors (Heroes)"
      title="HEROES"
      allLabel="All Heroes"
      accentLabel="Primary Category 01 • Male Lead Stars"
      subtitle="Browse leading male actors across Tollywood, Bollywood, Kollywood, Mollywood, Sandalwood, Hollywood, and Other Indian Film Industries with verified 2026 box office records."
    />
  );
}
