import { config, speciesById, upgradeById } from "./config";
import type { Customer, GameState, Pet } from "./types";

export function repLevel(sold: number): number {
  let level = 1;
  const marks = config.reputation.thresholds;
  for (let i = 0; i < marks.length; i += 1) {
    const mark = marks[i] ?? 0;
    if (sold >= mark) {
      level = i + 1;
    }
  }
  return level;
}

export function unlocked(state: GameState, id: string): boolean {
  const spec = speciesById(id);
  if (!spec) {
    return false;
  }
  return repLevel(state.sold) >= spec.rep;
}

export function habitatSlots(state: GameState): number {
  return config.economy.startHabitats + state.upgrades.habitat;
}

export function denCount(state: GameState): number {
  return config.economy.startDens + state.upgrades.den;
}

export function hatchSlots(state: GameState): number {
  return config.economy.startHatchery + state.upgrades.hatchery;
}

export function levelOf(state: GameState, id: string): number {
  if (id === "habitat") return state.upgrades.habitat;
  if (id === "den") return state.upgrades.den;
  if (id === "hatchery") return state.upgrades.hatchery;
  if (id === "counter") return state.upgrades.counter;
  if (id === "assistant") return state.upgrades.assistant;
  if (id === "quick") return state.upgrades.quick;
  if (id === "marketing") return state.upgrades.marketing;
  return 0;
}

export function setLevel(state: GameState, id: string, value: number): void {
  if (id === "habitat") state.upgrades.habitat = value;
  else if (id === "den") state.upgrades.den = value;
  else if (id === "hatchery") state.upgrades.hatchery = value;
  else if (id === "counter") state.upgrades.counter = value;
  else if (id === "assistant") state.upgrades.assistant = value;
  else if (id === "quick") state.upgrades.quick = value;
  else if (id === "marketing") state.upgrades.marketing = value;
}

export function upgradeCost(id: string, level: number): number {
  const row = upgradeById(id);
  if (!row) {
    return 0;
  }
  if (row.costs.length > 0) {
    return row.costs[level] ?? 0;
  }
  return Math.floor(row.cost * Math.pow(row.growth, level));
}

export function arrivalGap(state: GameState): number {
  const table = config.customers.intervals;
  const level = Math.min(state.upgrades.counter, table.length - 1);
  return table[level] ?? 12;
}

export function assistGap(state: GameState): number {
  const table = config.customers.assistantGaps;
  const level = Math.min(state.upgrades.assistant, table.length - 1);
  return table[level] ?? 0;
}

export function timeScale(state: GameState): number {
  const scale = 1 - state.upgrades.quick * config.upgrades.quickCut;
  if (scale < 0.2) {
    return 0.2;
  }
  return scale;
}

export function moodBonus(state: GameState): number {
  let bonus = 0;
  for (const spot of config.decor.spots) {
    const tier = state.decor[spot.id] ?? 0;
    if (tier >= 2) {
      bonus += config.decor.moodTop;
    } else if (tier >= 1) {
      bonus += config.decor.moodMiddle;
    }
  }
  return bonus;
}

export function moodTiers(state: GameState): number {
  let tiers = 0;
  for (const spot of config.decor.spots) {
    tiers += state.decor[spot.id] ?? 0;
  }
  return tiers;
}

export function marketingBonus(state: GameState): number {
  return state.upgrades.marketing * config.upgrades.marketingBonus;
}

export function salePrice(state: GameState, pet: Pet, customer: Customer): number {
  const spec = speciesById(pet.species);
  if (!spec) {
    return 0;
  }
  const mul = config.genetics.variantMul[pet.variant];
  let request = 0;
  if (customer.variant !== "" && customer.variant === pet.variant) {
    request = config.customers.variantPay;
  }
  const mood = moodBonus(state) + marketingBonus(state);
  let price = spec.price * mul * (1 + mood) * (1 + request);
  if (customer.vip) {
    price *= config.customers.vipPay;
  }
  if (customer.tip) {
    price *= 1 + config.customers.tipPay;
  }
  if (state.boostLeft > 0) {
    price *= config.economy.boostMul;
  }
  return Math.floor(price);
}
