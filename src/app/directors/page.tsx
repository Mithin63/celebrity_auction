"use client";

import React from "react";
import { CategoryDirectory } from "@/components/CategoryDirectory";

export default function DirectorsPage() {
  return (
    <CategoryDirectory
      category="Directors"
      title="DIRECTORS"
      allLabel="All Directors"
      accentLabel="Primary Category 03 • Visionary Filmmakers"
      subtitle="Explore blockbuster Indian and Hollywood directors with industry filters, popular movies, career profiles, and 2026 worldwide gross data."
    />
  );
}
