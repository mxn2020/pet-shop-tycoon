import { config, speciesById } from "./config";
import { discover } from "./indexBook";
import { makeAdult } from "./pets";
import { habitatSlots } from "./rules";
import { say } from "./text";
import type { Egg, GameState } from "./types";

export function warmEgg(state: GameState): boolean {
  if (state.gems < config.economy.eggWarmerGems) {
    say(state, "gemsLow");
    return false;
  }
  const egg = state.eggs.find((row) => row.left > 0);
  if (!egg) {
    return false;
  }
  state.gems -= config.economy.eggWarmerGems;
  egg.left = 0;
  return true;
}

export function hatchAll(state: GameState): boolean {
  if (state.hatchCool > 0) {
    say(state, "wait");
    return false;
  }
  if (state.gems < config.economy.hatchAllGems) {
    say(state, "gemsLow");
    return false;
  }
  state.gems -= config.economy.hatchAllGems;
  state.hatchCool = config.economy.hatchAllCool;
  for (const pet of state.pets) {
    if (pet.stage === "baby") {
      pet.stage = "adult";
      pet.left = 0;
    }
  }
  const remain: Egg[] = [];
  for (const egg of state.eggs) {
    if (state.pets.length >= habitatSlots(state)) {
      egg.left = 0;
      remain.push(egg);
      continue;
    }
    const pet = makeAdult(state, egg.species, egg.variant);
    state.pets.push(pet);
    discover(state, egg.species, egg.variant, true);
    state.day.hatched += 1;
    noteRare(state, egg.species, egg.variant);
  }
  state.eggs = remain;
  return true;
}

export function buyCharm(state: GameState): boolean {
  if (state.gems < config.economy.charmGems) {
    say(state, "gemsLow");
    return false;
  }
  state.gems -= config.economy.charmGems;
  state.charmLeft = config.genetics.charmSeconds;
  say(state, "bought");
  return true;
}

export function buyBoost(state: GameState): boolean {
  const hour = Math.floor(state.time / config.economy.hour);
  if (hour !== state.boostHour) {
    state.boostHour = hour;
    state.boostCount = 0;
  }
  if (state.boostCool > 0 || state.boostCount >= config.economy.boostPerHour) {
    say(state, "wait");
    return false;
  }
  const scaled = Math.floor(state.ips * config.economy.boostMinutes * 60);
  const price = Math.max(scaled, config.economy.boostMinCost);
  if (state.coins < price) {
    say(state, "poor");
    return false;
  }
  state.coins -= price;
  state.boostLeft = config.economy.boostSeconds;
  state.boostCool = config.economy.boostCool;
  state.boostCount += 1;
  say(state, "bought");
  return true;
}

function noteRare(state: GameState, species: string, variant: string): void {
  const spec = speciesById(species);
  if (!spec) {
    return;
  }
  if (variant === "golden" || spec.id === config.genetics.dragonId) {
    state.rarePopup = spec.id;
  }
}
