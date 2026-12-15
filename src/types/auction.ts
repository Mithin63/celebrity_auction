export const AUCTION_CATEGORIES = [
  "Male Actors (Heroes)",
  "Female Actors (Heroines)",
  "Directors",
  "Music Directors",
  "Supporting Actors",
  "Villains",
  "Comedians",
  "Cinematographers",
  "Producers",
  "Film Editors",
] as const;

export type CelebrityCategory = (typeof AUCTION_CATEGORIES)[number];

export const FILM_INDUSTRIES = [
  "Bollywood",
  "Tollywood",
  "Kollywood",
  "Mollywood",
  "Sandalwood",
  "Hollywood",
  "Other Indian Film Industries",
] as const;

export type FilmIndustry = (typeof FILM_INDUSTRIES)[number];

export const AUCTION_MODES = [
  "All India Cinema Auction",
  "Tollywood Auction",
  "Bollywood Auction",
  "Kollywood Auction",
  "Mollywood Auction",
  "Sandalwood Auction",
  "Hollywood Auction",
  "Other Indian Cinema Auction",
  "Heroes Only Auction",
  "Directors Only Auction",
  "Custom Category Auction",
  "Random Celebrity Auction",
] as const;

export type AuctionMode = (typeof AUCTION_MODES)[number];

export const WINNING_MODES = [
  "Highest Combined Collection",
  "Best Budget Management",
  "Highest ROI",
  "Best Complete Movie Team",
] as const;

export type WinningMode = (typeof WINNING_MODES)[number];

export type CelebrityStatus = "Available" | "Sold" | "Unsold";

export interface Celebrity {
  id: string;
  name: string;
  category: CelebrityCategory;
  industry: FilmIndustry;
  highestMovie: string;
  highestCollectionCr: number;
  movieYear: number;
  basePriceCr: number;
  photoUrl: string;
  boxOfficeSource: string;
  isDisputedOrEstimated: boolean;
  boxOfficeNote?: string;
  tagline?: string;
  popularMovies?: string[];
  careerInfo?: string;
  isActive?: boolean;
  productionBudgetCr?: number;
  indiaNetCr?: number;
  indiaGrossCr?: number;
  overseasGrossCr?: number;
  verdict?: string;
  lastUpdated?: string;
}

export type MovieVerdict =
  | "All-Time Blockbuster"
  | "Blockbuster"
  | "Super Hit"
  | "Hit"
  | "Average"
  | "Flop"
  | "Provisional / Running";

export interface MovieFinancial {
  id: string;
  movieName: string;
  releaseYear: number;
  industry: FilmIndustry;
  productionBudgetCr: number | null;
  worldwideGrossCr: number;
  indiaNetCr: number | null;
  indiaGrossCr: number | null;
  overseasGrossCr: number | null;
  verdict: MovieVerdict;
  source: string;
  lastUpdated: string;
  isEstimatedOrDisputed: boolean;
  isProvisional?: boolean;
  financialNote?: string;
  leadCast?: string[];
  director?: string;
}

export interface RoomCelebrityState {
  celebrityId: string;
  status: CelebrityStatus;
  currentBidCr: number;
  soldToPlayerId: string | null;
  soldPriceCr: number | null;
  round: number;
}

export type TeamRequirements = Record<CelebrityCategory, number>;

export const DEFAULT_TEAM_REQUIREMENTS: TeamRequirements = {
  "Male Actors (Heroes)": 1,
  "Female Actors (Heroines)": 1,
  Directors: 1,
  "Music Directors": 1,
  Villains: 1,
  "Supporting Actors": 2,
  Comedians: 1,
  Cinematographers: 1,
  "Film Editors": 1,
  Producers: 0,
};

export interface AuctionSettings {
  mode: AuctionMode;
  industries: FilmIndustry[];
  categories: CelebrityCategory[];
  startingBudgetCr: number;
  countdownSeconds: 5 | 10 | 15 | 20 | 30;
  defaultIncrementCr: 1 | 2 | 5 | 10;
  allowedIncrements: (1 | 2 | 5 | 10)[];
  winningMode: WinningMode;
  teamRequirements: TeamRequirements;
  maxLots: number;
  maxPlayers: number;
  allowSpectators: boolean;
}

export const DEFAULT_AUCTION_SETTINGS: AuctionSettings = {
  mode: "All India Cinema Auction",
  industries: [
    "Bollywood",
    "Tollywood",
    "Kollywood",
    "Mollywood",
    "Sandalwood",
    "Other Indian Film Industries",
  ],
  categories: [...AUCTION_CATEGORIES],
  startingBudgetCr: 300,
  countdownSeconds: 15,
  defaultIncrementCr: 2,
  allowedIncrements: [1, 2, 5, 10],
  winningMode: "Highest Combined Collection",
  teamRequirements: { ...DEFAULT_TEAM_REQUIREMENTS },
  maxLots: 60,
  maxPlayers: 20,
  allowSpectators: true,
};

export interface RoomPlayer {
  id: string;
  name: string;
  teamName: string;
  teamLogo: string;
  movieTitle: string;
  isHost: boolean;
  isReady: boolean;
  isSpectator: boolean;
  isAi: boolean;
  startingBudgetCr: number;
  spentCr: number;
  remainingBudgetCr: number;
  connected: boolean;
  joinedAt: string;
}

export interface CurrentLotState {
  celebrityId: string;
  lotNumber: number;
  totalLots: number;
  round: 1 | 2;
  startingPriceCr: number;
  currentBidCr: number;
  highestBidderId: string | null;
  highestBidderName: string | null;
  highestBidderTeam: string | null;
  timerEndsAt: number | null; // epoch ms when active
  pausedRemainingMs: number | null;
  bidCount: number;
  lastResult?: {
    celebrityId: string;
    outcome: "SOLD" | "UNSOLD";
    winnerId: string | null;
    winnerName: string | null;
    winnerTeam: string | null;
    finalPriceCr: number;
    timestamp: number;
  } | null;
}

export interface BidEvent {
  id: string;
  roomCode: string;
  celebrityId: string;
  celebrityName: string;
  playerId: string;
  playerName: string;
  teamName: string;
  amountCr: number;
  round: number;
  createdAt: string;
}

export type RoomStatus =
  | "lobby"
  | "live"
  | "paused"
  | "unsold_round"
  | "completed";

export interface AuctionRoomState {
  code: string;
  name: string;
  hostPlayerId: string;
  status: RoomStatus;
  isSinglePlayerDemo: boolean;
  settings: AuctionSettings;
  lotQueue: string[];
  unsoldQueue: string[];
  currentLotIndex: number;
  currentLot: CurrentLotState | null;
  players: RoomPlayer[];
  lots: Record<string, RoomCelebrityState>;
  bids: BidEvent[];
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  player: RoomPlayer;
  purchasedCelebrities: (Celebrity & { purchasePriceCr: number })[];
  totalSpentCr: number;
  remainingBudgetCr: number;
  celebrityCount: number;
  combinedCollectionCr: number;
  roiScore: number;
  requiredSlots: number;
  filledRequiredSlots: number;
  isTeamComplete: boolean;
  completionPercent: number;
  winningScore: number;
}
