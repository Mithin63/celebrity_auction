"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AuctionRoomState,
  AuctionSettings,
  Celebrity,
  MovieFinancial,
  RoomPlayer,
} from "@/types/auction";
import { audioEngine } from "@/lib/audio";

interface SessionData {
  roomCode: string;
  playerId: string;
}

interface AuctionContextValue {
  celebrities: Celebrity[];
  celebrityMap: Record<string, Celebrity>;
  loadingCelebrities: boolean;
  refreshCelebrities: () => Promise<void>;

  movies: MovieFinancial[];
  loadingMovies: boolean;
  refreshMovies: () => Promise<void>;

  room: AuctionRoomState | null;
  roomCode: string | null;
  playerId: string | null;
  currentPlayer: RoomPlayer | null;
  isHost: boolean;
  connectionStatus: "idle" | "connecting" | "live" | "error";
  lastError: string | null;
  clearError: () => void;

  soundEnabled: boolean;
  musicEnabled: boolean;
  toggleSound: () => void;
  toggleMusic: () => void;

  createRoom: (payload: {
    roomName: string;
    hostName: string;
    teamName: string;
    teamLogo: string;
    movieTitle?: string;
    settings?: Partial<AuctionSettings>;
    isSinglePlayerDemo?: boolean;
  }) => Promise<{ ok: boolean; code?: string; error?: string }>;

  joinRoom: (payload: {
    code: string;
    playerName: string;
    teamName: string;
    teamLogo: string;
    movieTitle?: string;
    isSpectator?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;

  loadRoom: (code: string) => Promise<void>;
  leaveRoom: () => void;
  placeBid: (celebrityId: string, bidAmountCr: number) => Promise<{ ok: boolean; error?: string }>;
  controlRoom: (
    action:
      | "start"
      | "pause"
      | "resume"
      | "skip"
      | "close_lot"
      | "expire"
      | "unsold_round"
      | "complete"
      | "restart",
    extra?: { celebrityId?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  updateSettings: (settings: Partial<AuctionSettings>) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (patch: {
    isReady?: boolean;
    name?: string;
    teamName?: string;
    teamLogo?: string;
    movieTitle?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  removePlayer: (targetPlayerId: string) => Promise<{ ok: boolean; error?: string }>;
}

const STORAGE_KEY = "cine_auction_session_v1";

const AuctionContext = createContext<AuctionContextValue | null>(null);

export function AuctionProvider({ children }: { children: React.ReactNode }) {
  const [celebrities, setCelebrities] = useState<Celebrity[]>([]);
  const [loadingCelebrities, setLoadingCelebrities] = useState(true);
  const [movies, setMovies] = useState<MovieFinancial[]>([]);
  const [loadingMovies, setLoadingMovies] = useState(true);

  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<AuctionRoomState | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    "idle" | "connecting" | "live" | "error"
  >("idle");
  const [lastError, setLastError] = useState<string | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);

  const eventSourceRef = useRef<EventSource | null>(null);

  const refreshCelebrities = useCallback(async () => {
    try {
      const res = await fetch("/api/celebrities", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCelebrities(data.celebrities || []);
      }
    } catch (err) {
      console.error("Failed to fetch celebrities:", err);
    } finally {
      setLoadingCelebrities(false);
    }
  }, []);

  const refreshMovies = useCallback(async () => {
    try {
      const res = await fetch("/api/movies", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMovies(data.movies || []);
      }
    } catch (err) {
      console.error("Failed to fetch movies:", err);
    } finally {
      setLoadingMovies(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/celebrities", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.celebrities) setCelebrities(data.celebrities);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCelebrities(false);
      });

    fetch("/api/movies", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.movies) setMovies(data.movies);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingMovies(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Restore persisted session for seamless reconnection
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SessionData;
          if (parsed.roomCode && parsed.playerId) {
            setRoomCode(parsed.roomCode.toUpperCase());
            setPlayerId(parsed.playerId);
            setConnectionStatus("connecting");
          }
        }
      } catch {
        // ignore
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const persistSession = useCallback((code: string | null, pid: string | null) => {
    try {
      if (code && pid) {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ roomCode: code.toUpperCase(), playerId: pid })
        );
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, []);

  // Subscribe to real-time SSE stream whenever roomCode changes
  useEffect(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    if (!roomCode) {
      return;
    }

    let cancelled = false;

    const connectSse = () => {
      const es = new EventSource(`/api/rooms/${roomCode}/stream`);
      eventSourceRef.current = es;

      es.onmessage = (evt) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(evt.data);
          if (payload.type === "room_state" && payload.room) {
            setRoom(payload.room);
            setConnectionStatus("live");
            setLastError(null);
          } else if (payload.type === "error") {
            setLastError(payload.error || "Room connection error");
            setConnectionStatus("error");
          }
        } catch {
          // ignore malformed keepalive
        }
      };

      es.onerror = () => {
        if (cancelled) return;
        setConnectionStatus("connecting");
      };
    };

    connectSse();

    // Backup lightweight sync every 3.5s for extra mobile resilience
    const fallbackTimer = setInterval(async () => {
      if (cancelled || !roomCode) return;
      try {
        const res = await fetch(`/api/rooms/${roomCode}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.room) {
            setRoom((prev) =>
              !prev || data.room.version >= prev.version ? data.room : prev
            );
          }
        }
      } catch {
        // ignore transient errors
      }
    }, 3500);

    return () => {
      cancelled = true;
      clearInterval(fallbackTimer);
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [roomCode]);

  const celebrityMap = useMemo(
    () => Object.fromEntries(celebrities.map((c) => [c.id, c])),
    [celebrities]
  );

  const currentPlayer = useMemo(
    () => room?.players.find((p) => p.id === playerId) ?? null,
    [room, playerId]
  );

  const isHost = Boolean(
    room && playerId && room.hostPlayerId === playerId
  );

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      audioEngine.setSoundEnabled(next);
      return next;
    });
  }, []);

  const toggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      audioEngine.setMusicEnabled(next);
      return next;
    });
  }, []);

  const createRoom: AuctionContextValue["createRoom"] = useCallback(
    async (payload) => {
      try {
        const res = await fetch("/api/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Failed to create room" };
        }
        setRoom(data.room);
        setRoomCode(data.room.code);
        setPlayerId(data.playerId);
        persistSession(data.room.code, data.playerId);
        setLastError(null);
        return { ok: true, code: data.room.code };
      } catch {
        return { ok: false, error: "Network error creating room" };
      }
    },
    [persistSession]
  );

  const joinRoom: AuctionContextValue["joinRoom"] = useCallback(
    async (payload) => {
      try {
        const code = payload.code.trim().toUpperCase();
        const res = await fetch(`/api/rooms/${code}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            existingPlayerId:
              roomCode === code && playerId ? playerId : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Failed to join room" };
        }
        setRoom(data.room);
        setRoomCode(data.room.code);
        setPlayerId(data.playerId);
        persistSession(data.room.code, data.playerId);
        setLastError(null);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error joining room" };
      }
    },
    [persistSession, playerId, roomCode]
  );

  const loadRoom = useCallback(async (code: string) => {
    const upper = code.trim().toUpperCase();
    const res = await fetch(`/api/rooms/${upper}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.room) {
        setRoom(data.room);
        setRoomCode(upper);
      }
    }
  }, []);

  const leaveRoom = useCallback(() => {
    setRoomCode(null);
    setPlayerId(null);
    setRoom(null);
    setConnectionStatus("idle");
    persistSession(null, null);
  }, [persistSession]);

  const placeBid: AuctionContextValue["placeBid"] = useCallback(
    async (celebrityId, bidAmountCr) => {
      if (!roomCode || !playerId) {
        return { ok: false, error: "You must join a room to bid." };
      }
      try {
        const res = await fetch(`/api/rooms/${roomCode}/bid`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerId, celebrityId, bidAmountCr }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Bid rejected" };
        }
        setRoom(data.room);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error placing bid" };
      }
    },
    [roomCode, playerId]
  );

  const controlRoom: AuctionContextValue["controlRoom"] = useCallback(
    async (action, extra) => {
      if (!roomCode) return { ok: false, error: "No active room" };
      try {
        const res = await fetch(`/api/rooms/${roomCode}/control`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, playerId, ...extra }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Control failed" };
        }
        setRoom(data.room);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error" };
      }
    },
    [roomCode, playerId]
  );

  const updateSettings: AuctionContextValue["updateSettings"] = useCallback(
    async (settings) => {
      if (!roomCode || !playerId) return { ok: false, error: "No active room" };
      try {
        const res = await fetch(`/api/rooms/${roomCode}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_settings",
            playerId,
            settings,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Failed to update settings" };
        }
        setRoom(data.room);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error" };
      }
    },
    [roomCode, playerId]
  );

  const updateProfile: AuctionContextValue["updateProfile"] = useCallback(
    async (patch) => {
      if (!roomCode || !playerId) return { ok: false, error: "No active room" };
      try {
        const res = await fetch(`/api/rooms/${roomCode}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerId, ...patch }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Update failed" };
        }
        setRoom(data.room);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error" };
      }
    },
    [roomCode, playerId]
  );

  const removePlayer: AuctionContextValue["removePlayer"] = useCallback(
    async (targetPlayerId) => {
      if (!roomCode || !playerId) return { ok: false, error: "No active room" };
      try {
        const res = await fetch(`/api/rooms/${roomCode}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "remove_player",
            playerId,
            targetPlayerId,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Remove failed" };
        }
        setRoom(data.room);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error" };
      }
    },
    [roomCode, playerId]
  );

  return (
    <AuctionContext.Provider
      value={{
        celebrities,
        celebrityMap,
        loadingCelebrities,
        refreshCelebrities,
        movies,
        loadingMovies,
        refreshMovies,
        room,
        roomCode,
        playerId,
        currentPlayer,
        isHost,
        connectionStatus,
        lastError,
        clearError: () => setLastError(null),
        soundEnabled,
        musicEnabled,
        toggleSound,
        toggleMusic,
        createRoom,
        joinRoom,
        loadRoom,
        leaveRoom,
        placeBid,
        controlRoom,
        updateSettings,
        updateProfile,
        removePlayer,
      }}
    >
      {children}
    </AuctionContext.Provider>
  );
}

export function useAuction() {
  const ctx = useContext(AuctionContext);
  if (!ctx) {
    throw new Error("useAuction must be used inside AuctionProvider");
  }
  return ctx;
}
