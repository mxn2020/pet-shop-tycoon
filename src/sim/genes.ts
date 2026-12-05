import { config, speciesById, speciesByTier } from "./config";
import { rand } from "./rng";
import { repLevel } from "./rules";
import type { GameState, Pet, Variant } from "./types";

export function rollSpecies(state: GameState, a: Pet, b: Pet): string {
  if (repLevel(state.sold) >= config.genetics.dragonRep && dragonPair(a.species, b.species)) {
    const chance = config.genetics.dragonChance * charmMul(state);
    if (rand(state) < chance) {
      return config.genetics.dragonId;
    }
  }
  if (a.species === b.species) {
    return a.species;
  }
  const pair = ordered(a.species, b.species);
  if (!pair) {
    return a.species;
  }
  if (pair.high.tier - pair.low.tier > config.genetics.tierGap) {
    return pair.high.id;
  }
  const roll = rand(state);
  if (roll < config.genetics.parentEach) {
    return pair.low.id;
  }
  if (roll < config.genetics.parentEach * 2) {
    return pair.high.id;
  }
  const next = speciesByTier(pair.high.tier + 1);
  if (next && next.id !== config.genetics.dragonId && repLevel(state.sold) >= next.rep) {
    return next.id;
  }
  if (rand(state) < 0.5) {
    return pair.low.id;
  }
  return pair.high.id;
}

export function rollVariant(state: GameState, a: Pet, b: Pet): Variant {
  const spottedParents = (a.variant === "spotted" ? 1 : 0) + (b.variant === "spotted" ? 1 : 0);
  const goldenParents = (a.variant === "golden" ? 1 : 0) + (b.variant === "golden" ? 1 : 0);
  let spotted = config.genetics.spottedBase + config.genetics.spottedPerParent * spottedParents;
  let golden = config.genetics.goldenBase + config.genetics.goldenPerParent * goldenParents;
  if (spotted > config.genetics.spottedCap) {
    spotted = config.genetics.spottedCap;
  }
  if (golden > config.genetics.goldenCap) {
    golden = config.genetics.goldenCap;
  }
  const roll = rand(state);
  if (roll < golden) {
    return "golden";
  }
  if (roll < golden + spotted) {
    return "spotted";
  }
  return "normal";
}

export function pickPair(ready: Pet[]): { a: Pet; b: Pet } | null {
  let best: { a: Pet; b: Pet; score: number } | null = null;
  for (let i = 0; i < ready.length; i += 1) {
    for (let j = i + 1; j < ready.length; j += 1) {
      const a = ready[i];
      const b = ready[j];
      if (!a || !b) {
        continue;
      }
      const score = pairScore(a, b);
      if (score < 0) {
        continue;
      }
      if (!best || score > best.score) {
        best = { a, b, score };
      }
    }
  }
  if (!best) {
    return null;
  }
  return { a: best.a, b: best.b };
}

function pairScore(a: Pet, b: Pet): number {
  const sa = speciesById(a.species);
  const sb = speciesById(b.species);
  if (!sa || !sb) {
    return -1;
  }
  const gap = Math.abs(sa.tier - sb.tier);
  if (gap > config.genetics.tierGap) {
    return -1;
  }
  if (a.species === b.species) {
    return config.genetics.pairSame - sa.tier;
  }
  return config.genetics.pairCross - gap;
}

function ordered(aId: string, bId: string): { low: { id: string; tier: number }; high: { id: string; tier: number } } | null {
  const a = speciesById(aId);
  const b = speciesById(bId);
  if (!a || !b) {
    return null;
  }
  if (a.tier <= b.tier) {
    return { low: a, high: b };
  }
  return { low: b, high: a };
}

function dragonPair(a: string, b: string): boolean {
  const ax = config.genetics.dragonA;
  const fox = config.genetics.dragonB;
  if (a === ax && b === ax) {
    return true;
  }
  if (a === ax && b === fox) {
    return true;
  }
  return a === fox && b === ax;
}

function charmMul(state: GameState): number {
  if (state.charmLeft > 0) {
    return config.genetics.dragonCharmMul;
  }
  return 1;
}
