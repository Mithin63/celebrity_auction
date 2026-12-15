import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ALL_CELEBRITIES, CELEBRITY_BY_ID } from "@/data/celebrities";
import {
  AuctionRoomState,
  AuctionSettings,
  BidEvent,
  Celebrity,
  CurrentLotState,
  DEFAULT_AUCTION_SETTINGS,
  RoomCelebrityState,
  RoomPlayer,
} from "@/types/auction";
import {
  applyAuctionModePreset,
  buildLotQueue,
  generateRoomCode,
} from "@/lib/auction-utils";
import { publishRoomUpdate } from "./realtime";

declare global {
  var __cineAuctionDb: DatabaseSync | undefined;
}

const DATA_DIR = join(process.cwd(), "data");
const DB_PATH = join(DATA_DIR, "cine-auction.db");

function getDb(): DatabaseSync {
  if (!globalThis.__cineAuctionDb) {
    mkdirSync(DATA_DIR, { recursive: true });
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA synchronous = NORMAL;");
    db.exec(`
      CREATE TABLE IF NOT EXISTS celebrities (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        industry TEXT NOT NULL,
        highest_movie TEXT NOT NULL,
        highest_collection_cr REAL NOT NULL,
        movie_year INTEGER NOT NULL,
        base_price_cr REAL NOT NULL,
        photo_url TEXT NOT NULL DEFAULT '',
        box_office_source TEXT NOT NULL,
        is_disputed_or_estimated INTEGER NOT NULL DEFAULT 0,
        box_office_note TEXT,
        tagline TEXT
      );

      CREATE TABLE IF NOT EXISTS rooms (
        code TEXT PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    const countRow = db
      .prepare("SELECT COUNT(*) as cnt FROM celebrities")
      .get() as { cnt: number };

    if (countRow.cnt === 0) {
      const insert = db.prepare(`
        INSERT INTO celebrities (
          id, name, category, industry, highest_movie, highest_collection_cr,
          movie_year, base_price_cr, photo_url, box_office_source,
          is_disputed_or_estimated, box_office_note, tagline
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      db.exec("BEGIN IMMEDIATE;");
      try {
        for (const c of ALL_CELEBRITIES) {
          insert.run(
            c.id,
            c.name,
            c.category,
            c.industry,
            c.highestMovie,
            c.highestCollectionCr,
            c.movieYear,
            c.basePriceCr,
            c.photoUrl || "",
            c.boxOfficeSource,
            c.isDisputedOrEstimated ? 1 : 0,
            c.boxOfficeNote ?? null,
            c.tagline ?? null
          );
        }
        db.exec("COMMIT;");
      } catch (err) {
        db.exec("ROLLBACK;");
        throw err;
      }
    }

    globalThis.__cineAuctionDb = db;
  }
  return globalThis.__cineAuctionDb;
}

function rowToCelebrity(row: Record<string, unknown>): Celebrity {
  return {
    id: String(row.id),
    name: String(row.name),
    category: row.category as Celebrity["category"],
    industry: row.industry as Celebrity["industry"],
    highestMovie: String(row.highest_movie),
    highestCollectionCr: Number(row.highest_collection_cr),
    movieYear: Number(row.movie_year),
    basePriceCr: Number(row.base_price_cr),
    photoUrl: String(row.photo_url || ""),
    boxOfficeSource: String(row.box_office_source),
    isDisputedOrEstimated: Boolean(row.is_disputed_or_estimated),
    boxOfficeNote: row.box_office_note ? String(row.box_office_note) : undefined,
    tagline: row.tagline ? String(row.tagline) : undefined,
  };
}

export function getAllCelebrities(): Celebrity[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM celebrities ORDER BY highest_collection_cr DESC, name ASC")
    .all() as Record<string, unknown>[];
  return rows.map(rowToCelebrity);
}

export function getCelebrityMap(): Record<string, Celebrity> {
  const all = getAllCelebrities();
  return Object.fromEntries(all.map((c) => [c.id, c]));
}

export function upsertCelebrity(celeb: Celebrity): Celebrity {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO celebrities (
      id, name, category, industry, highest_movie, highest_collection_cr,
      movie_year, base_price_cr, photo_url, box_office_source,
      is_disputed_or_estimated, box_office_note, tagline
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      industry = excluded.industry,
      highest_movie = excluded.highest_movie,
      highest_collection_cr = excluded.highest_collection_cr,
      movie_year = excluded.movie_year,
      base_price_cr = excluded.base_price_cr,
      photo_url = excluded.photo_url,
      box_office_source = excluded.box_office_source,
      is_disputed_or_estimated = excluded.is_disputed_or_estimated,
      box_office_note = excluded.box_office_note,
      tagline = excluded.tagline
  `);
  stmt.run(
    celeb.id,
    celeb.name,
    celeb.category,
    celeb.industry,
    celeb.highestMovie,
    celeb.highestCollectionCr,
    celeb.movieYear,
    celeb.basePriceCr,
    celeb.photoUrl || "",
    celeb.boxOfficeSource || "Trade Reports",
    celeb.isDisputedOrEstimated ? 1 : 0,
    celeb.boxOfficeNote ?? null,
    celeb.tagline ?? null
  );
  return celeb;
}

export function bulkImportCelebrities(celebs: Celebrity[]): number {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const stmt = db.prepare(`
      INSERT INTO celebrities (
        id, name, category, industry, highest_movie, highest_collection_cr,
        movie_year, base_price_cr, photo_url, box_office_source,
        is_disputed_or_estimated, box_office_note, tagline
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        category = excluded.category,
        industry = excluded.industry,
        highest_movie = excluded.highest_movie,
        highest_collection_cr = excluded.highest_collection_cr,
        movie_year = excluded.movie_year,
        base_price_cr = excluded.base_price_cr,
        photo_url = excluded.photo_url,
        box_office_source = excluded.box_office_source,
        is_disputed_or_estimated = excluded.is_disputed_or_estimated,
        box_office_note = excluded.box_office_note,
        tagline = excluded.tagline
    `);
    for (const c of celebs) {
      stmt.run(
        c.id,
        c.name,
        c.category,
        c.industry,
        c.highestMovie,
        c.highestCollectionCr,
        c.movieYear,
        c.basePriceCr,
        c.photoUrl || "",
        c.boxOfficeSource || "Imported Data",
        c.isDisputedOrEstimated ? 1 : 0,
        c.boxOfficeNote ?? null,
        c.tagline ?? null
      );
    }
    db.exec("COMMIT;");
    return celebs.length;
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function deleteCelebrity(id: string): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM celebrities WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

function readRoomUnlocked(db: DatabaseSync, code: string): AuctionRoomState | null {
  const row = db
    .prepare("SELECT state_json FROM rooms WHERE code = ?")
    .get(code.toUpperCase()) as { state_json: string } | undefined;
  if (!row) return null;
  return JSON.parse(row.state_json) as AuctionRoomState;
}

function writeRoomUnlocked(db: DatabaseSync, room: AuctionRoomState) {
  room.version = (room.version || 0) + 1;
  room.updatedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO rooms (code, state_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(code) DO UPDATE SET
      state_json = excluded.state_json,
      updated_at = excluded.updated_at
  `).run(room.code, JSON.stringify(room), room.updatedAt);
}

export function getRoom(code: string): AuctionRoomState | null {
  const db = getDb();
  return readRoomUnlocked(db, code);
}

export function listRecentRooms(): {
  code: string;
  name: string;
  status: string;
  playerCount: number;
  mode: string;
  updatedAt: string;
}[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT state_json FROM rooms ORDER BY updated_at DESC LIMIT 12")
    .all() as { state_json: string }[];
  return rows.map((r) => {
    const s = JSON.parse(r.state_json) as AuctionRoomState;
    return {
      code: s.code,
      name: s.name,
      status: s.status,
      playerCount: s.players.filter((p) => !p.isSpectator).length,
      mode: s.settings.mode,
      updatedAt: s.updatedAt,
    };
  });
}

const AI_TEAM_PRESETS = [
  {
    name: "Vikram (AI)",
    teamName: "Deccan Dynamos",
    teamLogo: "🦁",
    movieTitle: "Garuda Samrajyam",
  },
  {
    name: "Ananya (AI)",
    teamName: "Mumbai Mavericks",
    teamLogo: "👑",
    movieTitle: "Shahenshah Chronicles",
  },
  {
    name: "Karthik (AI)",
    teamName: "Chennai Challengers",
    teamLogo: "🔥",
    movieTitle: "Thalaivar Rising",
  },
  {
    name: "Meera (AI)",
    teamName: "Bengaluru Blockbusters",
    teamLogo: "⚡",
    movieTitle: "Kaveri Gold",
  },
];

export function createRoom(input: {
  roomName: string;
  hostName: string;
  teamName: string;
  teamLogo: string;
  movieTitle?: string;
  settings?: Partial<AuctionSettings>;
  isSinglePlayerDemo?: boolean;
}): { room: AuctionRoomState; playerId: string } {
  const db = getDb();
  const celebs = getAllCelebrities();
  const mergedSettings: AuctionSettings = applyAuctionModePreset(
    input.settings?.mode ?? DEFAULT_AUCTION_SETTINGS.mode,
    {
      ...DEFAULT_AUCTION_SETTINGS,
      ...input.settings,
      teamRequirements: {
        ...DEFAULT_AUCTION_SETTINGS.teamRequirements,
        ...(input.settings?.teamRequirements || {}),
      },
    }
  );

  // Preserve custom industries/categories if mode is Custom Category Auction
  if (
    mergedSettings.mode === "Custom Category Auction" ||
    mergedSettings.mode === "Random Celebrity Auction"
  ) {
    if (input.settings?.industries?.length) {
      mergedSettings.industries = input.settings.industries;
    }
    if (input.settings?.categories?.length) {
      mergedSettings.categories = input.settings.categories;
    }
  }

  const now = new Date().toISOString();
  const hostId = `p_${crypto.randomUUID().slice(0, 8)}`;

  let code = generateRoomCode();
  while (readRoomUnlocked(db, code)) {
    code = generateRoomCode();
  }

  const hostPlayer: RoomPlayer = {
    id: hostId,
    name: input.hostName.trim() || "Host Producer",
    teamName: input.teamName.trim() || "Royal Studio XI",
    teamLogo: input.teamLogo || "🎬",
    movieTitle: input.movieTitle?.trim() || "Magnum Opus 2026",
    isHost: true,
    isReady: true,
    isSpectator: false,
    isAi: false,
    startingBudgetCr: mergedSettings.startingBudgetCr,
    spentCr: 0,
    remainingBudgetCr: mergedSettings.startingBudgetCr,
    connected: true,
    joinedAt: now,
  };

  const players: RoomPlayer[] = [hostPlayer];
  if (input.isSinglePlayerDemo) {
    AI_TEAM_PRESETS.forEach((ai, i) => {
      players.push({
        id: `ai_${i + 1}_${code.toLowerCase()}`,
        name: ai.name,
        teamName: ai.teamName,
        teamLogo: ai.teamLogo,
        movieTitle: ai.movieTitle,
        isHost: false,
        isReady: true,
        isSpectator: false,
        isAi: true,
        startingBudgetCr: mergedSettings.startingBudgetCr,
        spentCr: 0,
        remainingBudgetCr: mergedSettings.startingBudgetCr,
        connected: true,
        joinedAt: now,
      });
    });
  }

  const lots: Record<string, RoomCelebrityState> = {};
  for (const c of celebs) {
    lots[c.id] = {
      celebrityId: c.id,
      status: "Available",
      currentBidCr: c.basePriceCr,
      soldToPlayerId: null,
      soldPriceCr: null,
      round: 1,
    };
  }

  const lotQueue = buildLotQueue(celebs, mergedSettings);

  const room: AuctionRoomState = {
    code,
    name: input.roomName.trim() || "Grand Indian Cinema Auction",
    hostPlayerId: hostId,
    status: "lobby",
    isSinglePlayerDemo: Boolean(input.isSinglePlayerDemo),
    settings: mergedSettings,
    lotQueue,
    unsoldQueue: [],
    currentLotIndex: 0,
    currentLot: null,
    players,
    lots,
    bids: [],
    version: 0,
    createdAt: now,
    updatedAt: now,
  };

  db.exec("BEGIN IMMEDIATE;");
  try {
    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  publishRoomUpdate(room);
  return { room, playerId: hostId };
}

export function joinRoom(input: {
  code: string;
  playerName: string;
  teamName: string;
  teamLogo: string;
  movieTitle?: string;
  isSpectator?: boolean;
  existingPlayerId?: string;
}): { ok: true; room: AuctionRoomState; playerId: string } | { ok: false; error: string } {
  const db = getDb();
  const code = input.code.trim().toUpperCase();

  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: `Auction room "${code}" was not found.` };
    }

    // Reconnection check
    if (input.existingPlayerId) {
      const existing = room.players.find((p) => p.id === input.existingPlayerId);
      if (existing) {
        existing.connected = true;
        if (input.playerName.trim()) existing.name = input.playerName.trim();
        if (input.teamName.trim()) existing.teamName = input.teamName.trim();
        if (input.teamLogo) existing.teamLogo = input.teamLogo;
        if (input.movieTitle?.trim()) existing.movieTitle = input.movieTitle.trim();
        writeRoomUnlocked(db, room);
        db.exec("COMMIT;");
        publishRoomUpdate(room);
        return { ok: true, room, playerId: existing.id };
      }
    }

    const isSpectator = Boolean(input.isSpectator);
    if (isSpectator && !room.settings.allowSpectators) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Spectator mode is disabled for this room." };
    }

    const activeCount = room.players.filter((p) => !p.isSpectator).length;
    if (!isSpectator && activeCount >= Math.min(20, room.settings.maxPlayers)) {
      db.exec("ROLLBACK;");
      return {
        ok: false,
        error: `Room is full (max ${room.settings.maxPlayers} players). You can join as a spectator.`,
      };
    }

    if (!isSpectator && room.status !== "lobby") {
      // Allow late join if room has space, or match by name for reconnect
      const sameName = room.players.find(
        (p) =>
          p.name.toLowerCase() === input.playerName.trim().toLowerCase() && !p.isAi
      );
      if (sameName) {
        sameName.connected = true;
        writeRoomUnlocked(db, room);
        db.exec("COMMIT;");
        publishRoomUpdate(room);
        return { ok: true, room, playerId: sameName.id };
      }
    }

    const newId = `p_${crypto.randomUUID().slice(0, 8)}`;
    const player: RoomPlayer = {
      id: newId,
      name: input.playerName.trim() || "Producer",
      teamName: input.teamName.trim() || "Cinema Titans",
      teamLogo: input.teamLogo || "⭐",
      movieTitle: input.movieTitle?.trim() || "Dream Project",
      isHost: false,
      isReady: isSpectator,
      isSpectator,
      isAi: false,
      startingBudgetCr: room.settings.startingBudgetCr,
      spentCr: 0,
      remainingBudgetCr: room.settings.startingBudgetCr,
      connected: true,
      joinedAt: new Date().toISOString(),
    };

    room.players.push(player);
    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room, playerId: newId };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function updatePlayer(
  code: string,
  playerId: string,
  patch: {
    isReady?: boolean;
    name?: string;
    teamName?: string;
    teamLogo?: string;
    movieTitle?: string;
  }
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Player not found in room" };
    }
    if (typeof patch.isReady === "boolean") player.isReady = patch.isReady;
    if (patch.name?.trim()) player.name = patch.name.trim();
    if (patch.teamName?.trim()) player.teamName = patch.teamName.trim();
    if (patch.teamLogo) player.teamLogo = patch.teamLogo;
    if (patch.movieTitle?.trim()) player.movieTitle = patch.movieTitle.trim();

    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function updateRoomSettings(
  code: string,
  hostPlayerId: string,
  patch: Partial<AuctionSettings>
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  const celebs = getAllCelebrities();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only the host can change auction settings." };
    }

    const nextSettings: AuctionSettings = {
      ...room.settings,
      ...patch,
      teamRequirements: {
        ...room.settings.teamRequirements,
        ...(patch.teamRequirements || {}),
      },
    };

    room.settings = nextSettings;

    // If still in lobby, re-sync player starting budgets and lot queue
    if (room.status === "lobby") {
      for (const p of room.players) {
        p.startingBudgetCr = nextSettings.startingBudgetCr;
        p.spentCr = 0;
        p.remainingBudgetCr = nextSettings.startingBudgetCr;
      }
      room.lotQueue = buildLotQueue(celebs, nextSettings);
    }

    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function removePlayer(
  code: string,
  hostPlayerId: string,
  targetPlayerId: string
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only host can remove players." };
    }
    if (targetPlayerId === hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Host cannot remove themselves." };
    }
    room.players = room.players.filter((p) => p.id !== targetPlayerId);
    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

function makeLotState(
  celebrityId: string,
  lotNumber: number,
  totalLots: number,
  round: 1 | 2,
  countdownSeconds: number,
  celebMap: Record<string, Celebrity>,
  lastResult?: CurrentLotState["lastResult"]
): CurrentLotState {
  const celeb = celebMap[celebrityId] || CELEBRITY_BY_ID[celebrityId];
  const basePrice = celeb ? celeb.basePriceCr : 10;
  return {
    celebrityId,
    lotNumber,
    totalLots,
    round,
    startingPriceCr: basePrice,
    currentBidCr: basePrice,
    highestBidderId: null,
    highestBidderName: null,
    highestBidderTeam: null,
    timerEndsAt: Date.now() + countdownSeconds * 1000,
    pausedRemainingMs: null,
    bidCount: 0,
    lastResult: lastResult ?? null,
  };
}

export function startAuction(
  code: string,
  hostPlayerId: string
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  const celebs = getAllCelebrities();
  const celebMap = Object.fromEntries(celebs.map((c) => [c.id, c]));

  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only the host can start the auction." };
    }
    const activePlayers = room.players.filter((p) => !p.isSpectator);
    if (activePlayers.length < 2) {
      db.exec("ROLLBACK;");
      return {
        ok: false,
        error: "At least 2 active players are required to start the auction.",
      };
    }

    const queue = buildLotQueue(celebs, room.settings);
    if (queue.length === 0) {
      db.exec("ROLLBACK;");
      return {
        ok: false,
        error: "No celebrities match the selected industry/category filters.",
      };
    }

    room.lotQueue = queue;
    room.unsoldQueue = [];
    room.currentLotIndex = 0;
    room.status = "live";
    room.currentLot = makeLotState(
      queue[0],
      1,
      queue.length,
      1,
      room.settings.countdownSeconds,
      celebMap
    );

    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function pauseAuction(
  code: string,
  hostPlayerId: string
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only the host can pause the auction." };
    }
    if (room.status !== "live" && room.status !== "unsold_round") {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Auction is not currently active." };
    }
    if (room.currentLot && room.currentLot.timerEndsAt) {
      room.currentLot.pausedRemainingMs = Math.max(
        2000,
        room.currentLot.timerEndsAt - Date.now()
      );
      room.currentLot.timerEndsAt = null;
    }
    room.status = "paused";
    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function resumeAuction(
  code: string,
  hostPlayerId: string
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only the host can resume the auction." };
    }
    if (room.status !== "paused") {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Auction is not paused." };
    }
    if (room.currentLot) {
      const rem =
        room.currentLot.pausedRemainingMs ??
        room.settings.countdownSeconds * 1000;
      room.currentLot.timerEndsAt = Date.now() + rem;
      room.currentLot.pausedRemainingMs = null;
      room.status = room.currentLot.round === 2 ? "unsold_round" : "live";
    } else {
      room.status = "live";
    }
    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function placeBid(input: {
  code: string;
  playerId: string;
  celebrityId: string;
  bidAmountCr: number;
}): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  const celebMap = getCelebrityMap();

  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, input.code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.status !== "live" && room.status !== "unsold_round") {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Auction is not live right now." };
    }
    const lot = room.currentLot;
    if (!lot || lot.celebrityId !== input.celebrityId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "This celebrity is no longer on the block." };
    }

    const roomLot = room.lots[input.celebrityId];
    if (roomLot && roomLot.status === "Sold") {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Celebrity has already been sold." };
    }

    if (lot.timerEndsAt && Date.now() > lot.timerEndsAt + 900) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Countdown has already expired for this lot." };
    }

    const player = room.players.find((p) => p.id === input.playerId);
    if (!player) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Player is not a member of this room." };
    }
    if (player.isSpectator) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Spectators cannot place bids." };
    }
    if (lot.highestBidderId === player.id) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "You already hold the highest bid." };
    }

    const minValidBid =
      lot.highestBidderId === null
        ? lot.startingPriceCr
        : lot.currentBidCr + 1;

    if (
      !Number.isFinite(input.bidAmountCr) ||
      input.bidAmountCr < minValidBid
    ) {
      db.exec("ROLLBACK;");
      return {
        ok: false,
        error: `Minimum valid bid is ₹${minValidBid} Cr.`,
      };
    }

    if (input.bidAmountCr > player.remainingBudgetCr) {
      db.exec("ROLLBACK;");
      return {
        ok: false,
        error: `Insufficient budget! You have ₹${player.remainingBudgetCr} Cr remaining.`,
      };
    }

    // Update current lot atomically and reset countdown timer
    lot.currentBidCr = input.bidAmountCr;
    lot.highestBidderId = player.id;
    lot.highestBidderName = player.name;
    lot.highestBidderTeam = player.teamName;
    lot.timerEndsAt = Date.now() + room.settings.countdownSeconds * 1000;
    lot.bidCount += 1;

    if (room.lots[lot.celebrityId]) {
      room.lots[lot.celebrityId].currentBidCr = input.bidAmountCr;
    }

    const celeb = celebMap[lot.celebrityId] || CELEBRITY_BY_ID[lot.celebrityId];
    const bidEvent: BidEvent = {
      id: `bid_${crypto.randomUUID().slice(0, 10)}`,
      roomCode: room.code,
      celebrityId: lot.celebrityId,
      celebrityName: celeb?.name || lot.celebrityId,
      playerId: player.id,
      playerName: player.name,
      teamName: player.teamName,
      amountCr: input.bidAmountCr,
      round: lot.round,
      createdAt: new Date().toISOString(),
    };
    room.bids.unshift(bidEvent);
    if (room.bids.length > 500) room.bids.length = 500;

    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function finalizeCurrentLot(input: {
  code: string;
  celebrityId?: string;
  actorPlayerId?: string;
  forceSkip?: boolean;
  forceHammer?: boolean;
}): { ok: true; room: AuctionRoomState; outcome?: "SOLD" | "UNSOLD" } | { ok: false; error: string } {
  const db = getDb();
  const celebMap = getCelebrityMap();

  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, input.code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.status !== "live" && room.status !== "unsold_round") {
      db.exec("COMMIT;");
      return { ok: true, room };
    }
    const lot = room.currentLot;
    if (!lot) {
      db.exec("COMMIT;");
      return { ok: true, room };
    }
    if (input.celebrityId && lot.celebrityId !== input.celebrityId) {
      // Already finalized by another client — idempotent return
      db.exec("COMMIT;");
      return { ok: true, room };
    }

    const isHostOverride =
      Boolean(input.forceSkip || input.forceHammer) &&
      input.actorPlayerId === room.hostPlayerId;

    if (
      !isHostOverride &&
      lot.timerEndsAt &&
      Date.now() < lot.timerEndsAt - 300
    ) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Countdown has not expired yet." };
    }

    let outcome: "SOLD" | "UNSOLD" = "UNSOLD";
    let winnerId: string | null = null;
    let winnerName: string | null = null;
    let winnerTeam: string | null = null;
    let finalPriceCr = lot.currentBidCr;

    if (!input.forceSkip && lot.highestBidderId) {
      const winner = room.players.find((p) => p.id === lot.highestBidderId);
      if (winner && winner.remainingBudgetCr >= lot.currentBidCr) {
        winner.spentCr += lot.currentBidCr;
        winner.remainingBudgetCr = Number(
          (winner.remainingBudgetCr - lot.currentBidCr).toFixed(2)
        );
        outcome = "SOLD";
        winnerId = winner.id;
        winnerName = winner.name;
        winnerTeam = winner.teamName;
        finalPriceCr = lot.currentBidCr;

        room.lots[lot.celebrityId] = {
          celebrityId: lot.celebrityId,
          status: "Sold",
          currentBidCr: finalPriceCr,
          soldToPlayerId: winner.id,
          soldPriceCr: finalPriceCr,
          round: lot.round,
        };
      }
    }

    if (outcome === "UNSOLD") {
      room.lots[lot.celebrityId] = {
        celebrityId: lot.celebrityId,
        status: "Unsold",
        currentBidCr: lot.startingPriceCr,
        soldToPlayerId: null,
        soldPriceCr: null,
        round: lot.round,
      };
      if (lot.round === 1 && !room.unsoldQueue.includes(lot.celebrityId)) {
        room.unsoldQueue.push(lot.celebrityId);
      }
    }

    const lastResult: CurrentLotState["lastResult"] = {
      celebrityId: lot.celebrityId,
      outcome,
      winnerId,
      winnerName,
      winnerTeam,
      finalPriceCr,
      timestamp: Date.now(),
    };

    const activeQueue = lot.round === 2 ? room.unsoldQueue : room.lotQueue;
    const nextIdx = room.currentLotIndex + 1;

    if (nextIdx < activeQueue.length) {
      room.currentLotIndex = nextIdx;
      const nextLot = makeLotState(
        activeQueue[nextIdx],
        nextIdx + 1,
        activeQueue.length,
        lot.round,
        room.settings.countdownSeconds,
        celebMap,
        lastResult
      );
      // Add 2.5s buffer so players see SOLD/UNSOLD hammer banner before next countdown runs down
      if (nextLot.timerEndsAt) nextLot.timerEndsAt += 2500;
      room.currentLot = nextLot;
    } else {
      room.currentLot = null;
      if (lot.round === 1 && room.unsoldQueue.length > 0) {
        // Pause cleanly before optional Unsold Round, storing lastResult in a lightweight way?
        // Actually set status to "paused" and currentLotIndex = activeQueue.length so host can launch Unsold Round or Finish!
        room.currentLotIndex = activeQueue.length;
        room.status = "paused";
      } else {
        room.status = "completed";
      }
    }

    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room, outcome };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function startUnsoldRound(
  code: string,
  hostPlayerId: string
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  const celebMap = getCelebrityMap();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only host can start the unsold round." };
    }
    const unsoldIds = Object.values(room.lots)
      .filter((l) => l.status === "Unsold")
      .map((l) => l.celebrityId);

    const queue = room.unsoldQueue.length > 0 ? room.unsoldQueue : unsoldIds;
    if (queue.length === 0) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "No unsold celebrities available for round 2." };
    }

    room.unsoldQueue = queue;
    room.currentLotIndex = 0;
    room.status = "unsold_round";
    room.currentLot = makeLotState(
      queue[0],
      1,
      queue.length,
      2,
      room.settings.countdownSeconds,
      celebMap
    );

    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function completeAuction(
  code: string,
  hostPlayerId: string
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only host can conclude the auction." };
    }
    room.status = "completed";
    room.currentLot = null;
    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function restartAuction(
  code: string,
  hostPlayerId: string
): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const db = getDb();
  const celebs = getAllCelebrities();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const room = readRoomUnlocked(db, code);
    if (!room) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Room not found" };
    }
    if (room.hostPlayerId !== hostPlayerId) {
      db.exec("ROLLBACK;");
      return { ok: false, error: "Only host can restart the auction." };
    }

    for (const p of room.players) {
      p.spentCr = 0;
      p.remainingBudgetCr = room.settings.startingBudgetCr;
    }
    const lots: Record<string, RoomCelebrityState> = {};
    for (const c of celebs) {
      lots[c.id] = {
        celebrityId: c.id,
        status: "Available",
        currentBidCr: c.basePriceCr,
        soldToPlayerId: null,
        soldPriceCr: null,
        round: 1,
      };
    }
    room.lots = lots;
    room.lotQueue = buildLotQueue(celebs, room.settings);
    room.unsoldQueue = [];
    room.currentLotIndex = 0;
    room.currentLot = null;
    room.bids = [];
    room.status = "lobby";

    writeRoomUnlocked(db, room);
    db.exec("COMMIT;");
    publishRoomUpdate(room);
    return { ok: true, room };
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}
