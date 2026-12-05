import { CFG, SPECIES, species, tierOf } from "../core/config";
import type { Rng } from "../core/rng";
import type { Pet } from "./types";

const G = CFG.genetics;

/** Two adults may share a den when their species are the same or at most `maxTierGap` tiers apart. */
export function canPair(a: Pet, b: Pet): boolean {
  if (a.id === b.id || !a.adult || !b.adult) return false;
  return Math.abs(tierOf(a.sp) - tierOf(b.sp)) <= G.maxTierGap;
}

const isDragonPair = (a: Pet, b: Pet): boolean => G.dragon.pairs.some(([x, y]) => (a.sp === x && b.sp === y) || (a.sp === y && b.sp === x));

/** The chance of each variant for an egg: base plus a bonus per parent of that variant, capped. */
export function variantChances(a: Pet, b: Pet): { spotted: number; golden: number } {
  const sp = [a, b].filter((p) => p.v === 1).length, go = [a, b].filter((p) => p.v === 2).length;
  return { spotted: Math.min(G.spottedCap, G.spottedBase + G.spottedPerParent * sp), golden: Math.min(G.goldenCap, G.goldenBase + G.goldenPerParent * go) };
}

export function rollVariant(a: Pet, b: Pet, rng: Rng): number {
  const c = variantChances(a, b);
  if (rng.chance(c.golden)) return 2;
  return rng.chance(c.spotted) ? 1 : 0;
}

/** What egg two parents make. Same species: that species. Different: either parent (45% each) or the species one tier above the higher parent (10%), only when unlocked. The Dragonling is a mutation of Axolotl pairs at reputation 10. */
export function eggFor(a: Pet, b: Pet, rep: number, charm: boolean, rng: Rng): { sp: string; v: number } {
  const v = rollVariant(a, b, rng);
  if (rep >= G.dragon.minRep && isDragonPair(a, b) && rng.chance(G.dragon.chance * (charm ? G.dragon.charmMult : 1))) return { sp: G.dragon.species, v };
  if (a.sp === b.sp) return { sp: a.sp, v };
  const r = rng.next(), hi = Math.max(tierOf(a.sp), tierOf(b.sp));
  if (r < G.keepParent) return { sp: a.sp, v };
  if (r < 2 * G.keepParent) return { sp: b.sp, v };
  const up = SPECIES[hi];
  if (up && !up.mutationOnly && up.unlock <= rep) return { sp: up.id, v };
  return { sp: (rng.chance(0.5) ? a : b).sp, v };
}

/** The best pair among adults that are free (not in a den, cooldown over): the most valuable same-species pair first, else the best pair within the tier gap. */
export function bestPair(pets: Pet[]): [Pet, Pet] | null {
  const free = pets.filter((p) => p.adult && p.den < 0 && p.cd <= 0);
  const val = (p: Pet): number => species(p.sp).price * (p.v === 0 ? 1 : p.v === 1 ? 2 : 5);
  let best: [Pet, Pet] | null = null, bv = -1;
  for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
    const a = free[i]!, b = free[j]!;
    if (!canPair(a, b)) continue;
    const v = (a.sp === b.sp ? 1000 : 0) + val(a) + val(b);
    if (v > bv) { bv = v; best = [a, b]; }
  }
  return best;
}
