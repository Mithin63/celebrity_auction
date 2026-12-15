import { AuctionRoomState, Celebrity } from "@/types/auction";
import { computeTeamProgress } from "@/lib/auction-utils";
import { placeBid } from "@/lib/db/sqlite-store";

declare global {
  var __aiCooldowns: Record<string, number> | undefined;
}

function getAiCooldowns(): Record<string, number> {
  if (!globalThis.__aiCooldowns) globalThis.__aiCooldowns = {};
  return globalThis.__aiCooldowns;
}

/**
 * Evaluates whether an AI opponent in single-player demo mode should place a bid
 * on the active lot, and executes an atomic server-side bid if so.
 */
export function maybeExecuteAiBid(
  room: AuctionRoomState,
  celebMap: Record<string, Celebrity>
): AuctionRoomState {
  if (!room.isSinglePlayerDemo) return room;
  if (room.status !== "live" && room.status !== "unsold_round") return room;
  const lot = room.currentLot;
  if (!lot || !lot.timerEndsAt) return room;

  const now = Date.now();
  const remainingMs = lot.timerEndsAt - now;
  // Wait until the 2.2s SOLD/UNSOLD stamp celebration finishes before AI places opening bids
  if (remainingMs <= 400 || remainingMs > room.settings.countdownSeconds * 1000 + 200) {
    return room;
  }

  const cooldowns = getAiCooldowns();
  const key = `${room.code}:${lot.celebrityId}:${lot.bidCount}`;
  const lastAttempt = cooldowns[key] || 0;
  // Pace AI decisions so user can watch and react naturally
  if (now - lastAttempt < 2100) return room;
  cooldowns[key] = now;

  const celeb = celebMap[lot.celebrityId];
  if (!celeb) return room;

  const aiPlayers = room.players.filter(
    (p) =>
      p.isAi &&
      !p.isSpectator &&
      p.id !== lot.highestBidderId &&
      p.remainingBudgetCr > 0
  );

  if (aiPlayers.length === 0) return room;

  // Deterministic-ish fair valuation per AI player
  const budgetScale = room.settings.startingBudgetCr / 300;
  const starMultiplier =
    celeb.highestCollectionCr >= 1000
      ? 2.8
      : celeb.highestCollectionCr >= 500
      ? 2.2
      : celeb.highestCollectionCr >= 200
      ? 1.8
      : 1.4;

  // Shuffle AI candidates
  const shuffled = [...aiPlayers].sort(() => Math.random() - 0.5);

  for (const ai of shuffled) {
    // Check AI's current purchased team to see if they still need this category
    const aiPurchased: Celebrity[] = [];
    for (const l of Object.values(room.lots)) {
      if (l.status === "Sold" && l.soldToPlayerId === ai.id && celebMap[l.celebrityId]) {
        aiPurchased.push(celebMap[l.celebrityId]);
      }
    }
    const progress = computeTeamProgress(
      aiPurchased,
      room.settings.teamRequirements
    );
    const reqForCat = room.settings.teamRequirements[celeb.category] ?? 0;
    const haveForCat = progress.countsByCategory[celeb.category] || 0;
    const needsCategory = haveForCat < reqForCat;

    const maxWilling = Math.min(
      ai.remainingBudgetCr - Math.max(0, (progress.requiredSlots - progress.filledRequiredSlots - 1) * 5),
      Math.round(
        celeb.basePriceCr *
          starMultiplier *
          budgetScale *
          (needsCategory ? 1.25 : 0.72)
      )
    );

    const increment = room.settings.defaultIncrementCr || 2;
    const nextBid =
      lot.highestBidderId === null
        ? lot.startingPriceCr
        : lot.currentBidCr + (Math.random() > 0.75 ? increment * 2 : increment);

    if (nextBid <= maxWilling && nextBid <= ai.remainingBudgetCr) {
      // Slightly higher chance to bid when no one has bid yet or under 6s left
      const urgency = remainingMs < 6500 ? 0.85 : 0.55;
      if (Math.random() < urgency) {
        const res = placeBid({
          code: room.code,
          playerId: ai.id,
          celebrityId: lot.celebrityId,
          bidAmountCr: nextBid,
        });
        if (res.ok) return res.room;
      }
    }
  }

  return room;
}
