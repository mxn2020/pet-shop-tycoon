import { config } from "./config";
import { hashDay } from "./rng";
import { say } from "./text";
import type { DayStats, GameState, Quest } from "./types";

export function emptyDay(): DayStats {
  return {
    sold: 0,
    hatched: 0,
    bred: 0,
    spotted: 0,
    coins: 0,
    upgrades: 0,
    decor: 0,
    clean: 0,
    bestClean: 0,
    kinds: [],
    index: 0,
  };
}

export function dayKey(ms: number): string {
  const date = new Date(ms);
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dayNum(key: string): number {
  const parts = key.split("-");
  const year = Number(parts[0] ?? 0);
  const month = Number(parts[1] ?? 1);
  const day = Number(parts[2] ?? 1);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

export function ensureQuests(state: GameState, now: number): void {
  const today = dayKey(now);
  if (state.questDay !== "" && today < state.questDay) {
    syncQuests(state);
    return;
  }
  if (state.questDay === today && state.quests.length === 3) {
    syncQuests(state);
    return;
  }
  state.questDay = today;
  state.day = emptyDay();
  state.quests = rollThree(state, today);
  syncQuests(state);
}

export function syncQuests(state: GameState): void {
  for (const quest of state.quests) {
    quest.have = haveOf(state, quest.id);
  }
}

export function claimQuest(state: GameState, id: string): boolean {
  const quest = state.quests.find((row) => row.id === id);
  if (!quest || quest.claimed || quest.have < quest.need) {
    return false;
  }
  quest.claimed = true;
  const coins = Math.floor(state.ips * 60 * config.economy.questIncomeMinutes);
  state.coins += Math.max(coins, config.economy.questFloor);
  state.gems += quest.gems;
  say(state, "quest");
  return true;
}

function haveOf(state: GameState, id: string): number {
  if (id === "sell") return state.day.sold;
  if (id === "hatch") return state.day.hatched;
  if (id === "breed") return state.day.bred;
  if (id === "spotted") return state.day.spotted;
  if (id === "earn") return state.day.coins;
  if (id === "upgrade") return state.day.upgrades;
  if (id === "decor") return state.day.decor;
  if (id === "clean") return state.day.bestClean;
  if (id === "kinds") return state.day.kinds.length;
  if (id === "index") return state.day.index;
  return 0;
}

function rollThree(state: GameState, day: string): Quest[] {
  const list = config.quests.list;
  const picks: number[] = [];
  let cursor = hashDay(day);
  while (picks.length < 3 && picks.length < list.length) {
    cursor = (Math.imul(cursor, 1664525) + 1013904223) >>> 0;
    const index = cursor % list.length;
    if (!picks.includes(index)) {
      picks.push(index);
    }
  }
  const quests: Quest[] = [];
  for (const index of picks) {
    const row = list[index];
    if (!row) {
      continue;
    }
    const span = config.economy.questGemsSpan;
    const gems = config.economy.questGemsMin + (hashDay(`${day}:${row.id}`) % span);
    quests.push({
      id: row.id,
      need: needFor(state, row.id, row.need),
      have: 0,
      claimed: false,
      gems,
    });
  }
  return quests;
}

function needFor(state: GameState, id: string, base: number): number {
  if (id !== "earn") {
    return base;
  }
  const target = Math.floor(state.ips * 60 * config.economy.questEarnMinutes);
  if (target < config.economy.earnFloor) {
    return config.economy.earnFloor;
  }
  return target;
}
