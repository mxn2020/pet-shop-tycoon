import { breedBest } from "./breed";
import { config } from "./config";
import { spawnCustomer } from "./customers";
import { buyBoost, buyCharm, hatchAll, warmEgg } from "./gems";
import { denCount, habitatSlots, levelOf, repLevel, setLevel, unlocked, upgradeCost } from "./rules";
import { say } from "./text";
import type { Den, GameState } from "./types";
import { makeAdult } from "./pets";
import { discover } from "./indexBook";

export { breedBest, buyBoost, buyCharm, hatchAll, warmEgg };

export function buyUpgrade(state: GameState, id: string): boolean {
  const row = config.upgrades.list.find((item) => item.id === id);
  if (!row) {
    return false;
  }
  const level = levelOf(state, id);
  if (level >= row.max) {
    return false;
  }
  const cost = upgradeCost(id, level);
  if (state.coins < cost) {
    say(state, "poor");
    return false;
  }
  state.coins -= cost;
  setLevel(state, id, level + 1);
  state.day.upgrades += 1;
  if (id === "den") {
    syncDens(state);
  }
  if (state.tutorial === 2) {
    state.tutorial = 3;
  }
  state.resetArm = false;
  say(state, "bought");
  return true;
}

export function buyDecor(state: GameState, id: string): boolean {
  const spot = config.decor.spots.find((item) => item.id === id);
  if (!spot) {
    return false;
  }
  const tier = state.decor[id] ?? 0;
  if (tier >= 2) {
    return false;
  }
  if (tier === 1 && repLevel(state.sold) < config.reputation.topDecorRep) {
    say(state, "locked");
    return false;
  }
  const cost = tier === 0 ? spot.middle : spot.top;
  if (state.coins < cost) {
    say(state, "poor");
    return false;
  }
  state.coins -= cost;
  state.decor[id] = tier + 1;
  state.day.decor += 1;
  state.resetArm = false;
  say(state, "bought");
  return true;
}

export function buyPet(state: GameState, id: string): boolean {
  const spec = config.species.list.find((item) => item.id === id);
  if (!spec || !spec.market || !unlocked(state, id)) {
    say(state, "locked");
    return false;
  }
  if (state.pets.length >= habitatSlots(state)) {
    say(state, "full");
    return false;
  }
  const last = state.marketAt[id] ?? -9999;
  if (state.time - last < config.economy.marketGap) {
    say(state, "wait");
    return false;
  }
  const cost = spec.price * config.economy.marketMul;
  if (state.coins < cost) {
    say(state, "poor");
    return false;
  }
  state.coins -= cost;
  state.marketAt[id] = state.time;
  const pet = makeAdult(state, id, "normal");
  state.pets.push(pet);
  discover(state, id, "normal", true);
  state.resetArm = false;
  say(state, "bought");
  return true;
}

export function callVip(state: GameState): boolean {
  if (state.gems < config.economy.vipGems) {
    say(state, "gemsLow");
    return false;
  }
  if (state.customers.length >= config.customers.queueMax) {
    say(state, "full");
    return false;
  }
  state.gems -= config.economy.vipGems;
  spawnCustomer(state, true);
  return true;
}

export function doubleOffline(state: GameState): boolean {
  const cost = Math.floor(state.offlineCoins * config.economy.offlineDouble);
  if (state.offlineCoins <= 0 || state.coins < cost) {
    say(state, "poor");
    return false;
  }
  state.coins -= cost;
  state.coins += state.offlineCoins;
  state.offlineCoins = 0;
  return true;
}

export function syncDens(state: GameState): void {
  const need = denCount(state);
  while (state.dens.length < need) {
    const den: Den = { a: 0, b: 0, left: 0, hold: false };
    state.dens.push(den);
  }
}
