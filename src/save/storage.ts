import { createGame } from "../sim/create";
import { applyOffline } from "../sim/offline";
import { ensureQuests } from "../sim/quests";
import { migrate } from "../sim/save";
import { rollStreak } from "../sim/streak";
import { SAVE_VERSION, type GameState } from "../sim/types";

const KEY = "pet-shop-tycoon";

export function loadGame(now: number): GameState {
  const raw = readRaw();
  if (!raw) {
    return boot(createGame(now), now);
  }
  const data = parse(raw);
  if (!data) {
    return boot(createGame(now), now);
  }
  if (typeof data.version === "number" && data.version > SAVE_VERSION) {
    backup(raw);
    return boot(createGame(now), now);
  }
  const migrated = migrate(data);
  if (!migrated) {
    return boot(createGame(now), now);
  }
  migrated.live = true;
  applyOffline(migrated, now);
  return boot(migrated, now);
}

function boot(state: GameState, now: number): GameState {
  state.live = true;
  state.paused = false;
  ensureQuests(state, now);
  rollStreak(state, now);
  state.nowMs = now;
  return state;
}

export function saveGame(state: GameState): void {
  state.savedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function clearGame(): void {
  localStorage.removeItem(KEY);
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string): Partial<GameState> | null {
  try {
    const data = JSON.parse(raw) as Partial<GameState>;
    if (!data || typeof data !== "object") {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function backup(raw: string): void {
  try {
    localStorage.setItem(`${KEY}-backup`, raw);
  } catch {
    return;
  }
}
