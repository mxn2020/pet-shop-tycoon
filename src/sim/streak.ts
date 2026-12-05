import { config } from "./config";
import { discover } from "./indexBook";
import { makeAdult } from "./pets";
import { dayKey, dayNum } from "./quests";
import { say } from "./text";
import type { GameState } from "./types";

export function rollStreak(state: GameState, now: number): void {
  const today = dayKey(now);
  if (state.lastStreak === "") {
    state.streak = 1;
    state.lastStreak = today;
    state.grace = true;
  } else if (today < state.lastStreak || today === state.lastStreak) {
    return;
  } else {
    advance(state, today);
  }
  if (state.streakClaimed === today) {
    return;
  }
  applyStreak(state);
  state.streakClaimed = today;
}

function advance(state: GameState, today: string): void {
  const gap = dayNum(today) - dayNum(state.lastStreak);
  if (gap === 1) {
    state.streak += 1;
    state.grace = true;
  } else if (gap === 2 && state.grace) {
    state.streak += 1;
    state.grace = false;
  } else {
    state.streak = 1;
    state.grace = true;
  }
  state.lastStreak = today;
}

function applyStreak(state: GameState): void {
  const table = config.quests.streak;
  const index = (Math.max(state.streak, 1) - 1) % table.length;
  const row = table[index];
  if (!row) {
    return;
  }
  if (row.minutes > 0) {
    state.coins += Math.floor(state.ips * 60 * row.minutes);
  }
  state.gems += row.gems;
  if (row.pet) {
    const pet = makeAdult(state, config.economy.startSpecies, "spotted");
    state.pets.push(pet);
    discover(state, pet.species, pet.variant, true);
  }
  say(state, "streak");
}
