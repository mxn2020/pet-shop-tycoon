import { config } from "./config";
import type { GameState } from "./types";

const lines: Record<string, string> = {
  sold: config.texts.sold,
  bred: config.texts.bred,
  hatched: config.texts.hatched,
  left: config.texts.left,
  need: config.texts.need,
  confirm: config.texts.confirm,
  poor: config.texts.poor,
  gemsLow: config.texts.gemsLow,
  full: config.texts.full,
  locked: config.texts.locked,
  wait: config.texts.wait,
  bought: config.texts.bought,
  quest: config.texts.quest,
  streak: config.texts.streak,
  repUp: config.texts.repUp,
  rare: config.texts.rare,
  coming: config.texts.coming,
};

export function say(state: GameState, key: string): void {
  if (!state.live) {
    return;
  }
  state.toast = lines[key] ?? key;
  state.toastKey = key;
  state.toastUntil = state.nowMs + config.economy.toastMs;
}

export function speciesName(id: string): string {
  const names = config.texts.names;
  if (id in names) {
    return names[id as keyof typeof names];
  }
  return id;
}

export function coatName(id: string): string {
  const coats = config.texts.coats;
  if (id in coats) {
    return coats[id as keyof typeof coats];
  }
  return id;
}

export function upgradeName(id: string): string {
  const names = config.texts.upgradeNames;
  if (id in names) {
    return names[id as keyof typeof names];
  }
  return id;
}

export function decorName(id: string): string {
  const names = config.texts.decorNames;
  if (id in names) {
    return names[id as keyof typeof names];
  }
  return id;
}

export function questLine(id: string): string {
  const linesMap = config.texts.questLines;
  if (id in linesMap) {
    return linesMap[id as keyof typeof linesMap];
  }
  return id;
}
