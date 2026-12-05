import { createGame } from "./create";
import { SAVE_VERSION, type GameState } from "./types";

export function migrate(data: Partial<GameState>): GameState | null {
  if (typeof data.version !== "number") {
    return null;
  }
  if (data.version > SAVE_VERSION) {
    return null;
  }
  if (data.version < SAVE_VERSION) {
    return migrateLegacy(data);
  }
  if (!Array.isArray(data.pets) || !Array.isArray(data.eggs) || !Array.isArray(data.dens)) {
    return null;
  }
  return data as GameState;
}

function migrateLegacy(data: Partial<GameState>): GameState | null {
  const next = createGame(Date.now());
  if (typeof data.coins === "number" && data.coins >= 0) {
    next.coins = data.coins;
  }
  if (typeof data.gems === "number" && data.gems >= 0) {
    next.gems = data.gems;
  }
  next.version = SAVE_VERSION;
  return next;
}
