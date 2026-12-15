import {
  AUCTION_CATEGORIES,
  AuctionMode,
  AuctionRoomState,
  AuctionSettings,
  Celebrity,
  CelebrityCategory,
  FILM_INDUSTRIES,
  FilmIndustry,
  LeaderboardEntry,
  WinningMode,
} from "@/types/auction";

export function formatCr(amount: number): string {
  const rounded = Number.isInteger(amount) ? amount : Number(amount.toFixed(1));
  return `₹${rounded.toLocaleString("en-IN")} Cr`;
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function applyAuctionModePreset(
  mode: AuctionMode,
  current: AuctionSettings
): AuctionSettings {
  const base = { ...current, mode };
  switch (mode) {
    case "All India Cinema Auction":
      return {
        ...base,
        industries: [...FILM_INDUSTRIES],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Tollywood Auction":
      return {
        ...base,
        industries: ["Tollywood"],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Bollywood Auction":
      return {
        ...base,
        industries: ["Bollywood"],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Kollywood Auction":
      return {
        ...base,
        industries: ["Kollywood"],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Mollywood Auction":
      return {
        ...base,
        industries: ["Mollywood"],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Sandalwood Auction":
      return {
        ...base,
        industries: ["Sandalwood"],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Hollywood Auction":
      return {
        ...base,
        industries: ["Hollywood"],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Other Indian Cinema Auction":
      return {
        ...base,
        industries: ["Other Indian Film Industries"],
        categories: [...AUCTION_CATEGORIES],
      };
    case "Heroes Only Auction":
      return {
        ...base,
        industries: [...FILM_INDUSTRIES],
        categories: ["Male Actors (Heroes)"],
      };
    case "Directors Only Auction":
      return {
        ...base,
        industries: [...FILM_INDUSTRIES],
        categories: ["Directors"],
      };
    case "Random Celebrity Auction":
    case "Custom Category Auction":
    default:
      return base;
  }
}

export function buildLotQueue(
  celebrities: Celebrity[],
  settings: AuctionSettings
): string[] {
  const industrySet = new Set<FilmIndustry>(
    settings.industries.length ? settings.industries : FILM_INDUSTRIES
  );
  const categorySet = new Set<CelebrityCategory>(
    settings.categories.length ? settings.categories : AUCTION_CATEGORIES
  );

  let filtered = celebrities.filter(
    (c) =>
      c.isActive !== false &&
      industrySet.has(c.industry) &&
      categorySet.has(c.category)
  );

  if (filtered.length === 0) {
    filtered = celebrities.filter((c) => c.isActive !== false);
  }

  // Shuffle for Random mode, or interleave categories by marquee stars first
  const shuffled = [...filtered];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  if (settings.mode !== "Random Celebrity Auction") {
    // Keep top marquee stars weighted earlier while preserving variety
    shuffled.sort((a, b) => {
      const aScore = a.basePriceCr * 10 + Math.random() * 60;
      const bScore = b.basePriceCr * 10 + Math.random() * 60;
      return bScore - aScore;
    });
  }

  const limit = Math.max(5, Math.min(settings.maxLots || 60, shuffled.length));
  return shuffled.slice(0, limit).map((c) => c.id);
}

export function computeTeamProgress(
  purchased: Celebrity[],
  requirements: Record<CelebrityCategory, number>
) {
  const countsByCategory: Record<string, number> = {};
  for (const cat of AUCTION_CATEGORIES) countsByCategory[cat] = 0;
  for (const celeb of purchased) {
    countsByCategory[celeb.category] = (countsByCategory[celeb.category] || 0) + 1;
  }

  let requiredSlots = 0;
  let filledRequiredSlots = 0;

  for (const cat of AUCTION_CATEGORIES) {
    const req = Math.max(0, requirements[cat] ?? 0);
    requiredSlots += req;
    filledRequiredSlots += Math.min(req, countsByCategory[cat] || 0);
  }

  const isTeamComplete = requiredSlots > 0 && filledRequiredSlots >= requiredSlots;
  const completionPercent =
    requiredSlots === 0
      ? purchased.length > 0
        ? 100
        : 0
      : Math.round((filledRequiredSlots / requiredSlots) * 100);

  return {
    countsByCategory,
    requiredSlots,
    filledRequiredSlots,
    isTeamComplete,
    completionPercent,
  };
}

export function computeLeaderboard(
  room: AuctionRoomState,
  celebrityMap: Record<string, Celebrity>,
  overrideMode?: WinningMode
): LeaderboardEntry[] {
  const mode = overrideMode ?? room.settings.winningMode;
  const activePlayers = room.players.filter((p) => !p.isSpectator);

  const raw: Omit<LeaderboardEntry, "rank">[] = activePlayers.map((player) => {
    const purchasedCelebrities: (Celebrity & { purchasePriceCr: number })[] = [];

    for (const lot of Object.values(room.lots)) {
      if (lot.status === "Sold" && lot.soldToPlayerId === player.id) {
        const celeb = celebrityMap[lot.celebrityId];
        if (celeb) {
          purchasedCelebrities.push({
            ...celeb,
            purchasePriceCr: lot.soldPriceCr ?? celeb.basePriceCr,
          });
        }
      }
    }

    const totalSpentCr = player.spentCr;
    const remainingBudgetCr = player.remainingBudgetCr;
    const combinedCollectionCr = purchasedCelebrities.reduce(
      (sum, c) => sum + c.highestCollectionCr,
      0
    );
    const roiScore =
      totalSpentCr > 0
        ? Number((combinedCollectionCr / totalSpentCr).toFixed(2))
        : 0;

    const progress = computeTeamProgress(
      purchasedCelebrities,
      room.settings.teamRequirements
    );

    let winningScore = combinedCollectionCr;
    if (mode === "Highest ROI") {
      winningScore = roiScore;
    } else if (mode === "Best Budget Management") {
      // Rewards completing team while keeping high collection per Cr remaining
      winningScore =
        (progress.isTeamComplete ? 100000 : progress.completionPercent * 100) +
        remainingBudgetCr * 10 +
        combinedCollectionCr * 0.1;
    } else if (mode === "Best Complete Movie Team") {
      winningScore =
        (progress.isTeamComplete ? 1000000 : progress.completionPercent * 1000) +
        combinedCollectionCr;
    }

    return {
      player,
      purchasedCelebrities,
      totalSpentCr,
      remainingBudgetCr,
      celebrityCount: purchasedCelebrities.length,
      combinedCollectionCr,
      roiScore,
      requiredSlots: progress.requiredSlots,
      filledRequiredSlots: progress.filledRequiredSlots,
      isTeamComplete: progress.isTeamComplete,
      completionPercent: progress.completionPercent,
      winningScore,
    };
  });

  raw.sort((a, b) => {
    if (b.winningScore !== a.winningScore) return b.winningScore - a.winningScore;
    if (b.combinedCollectionCr !== a.combinedCollectionCr)
      return b.combinedCollectionCr - a.combinedCollectionCr;
    return b.remainingBudgetCr - a.remainingBudgetCr;
  });

  return raw.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export const TEAM_LOGO_OPTIONS = [
  { id: "crown", label: "Royal Crown", symbol: "👑" },
  { id: "clapper", label: "Cinema Clapper", symbol: "🎬" },
  { id: "lion", label: "Golden Lion", symbol: "🦁" },
  { id: "fire", label: "Box Office Fire", symbol: "🔥" },
  { id: "trophy", label: "Blockbuster Trophy", symbol: "🏆" },
  { id: "star", label: "Superstar", symbol: "⭐" },
  { id: "camera", label: "Pan-India Lens", symbol: "🎥" },
  { id: "tiger", label: "Roaring Tiger", symbol: "🐯" },
  { id: "bolt", label: "Mass Thunder", symbol: "⚡" },
  { id: "gem", label: "Diamond Studio", symbol: "💎" },
];
