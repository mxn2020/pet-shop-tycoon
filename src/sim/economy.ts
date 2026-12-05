import { CFG, SPECIES, SPOTS, UPGRADES, species, sec, upgrade } from "../core/config";
import type { Cust, Pet, State } from "./types";

/** All the formulas of the economy, as pure functions of the state (nothing here changes it). */
export const habitats = (s: State): number => CFG.upgrades.habitatBase + (s.up.habitat ?? 0);
export const denCount = (s: State): number => 1 + (s.up.den ?? 0);
export const hatchSlots = (s: State): number => 1 + (s.up.hatchery ?? 0);

export function upgradeCost(id: string, level: number): number {
  const u = upgrade(id);
  return u.costs ? u.costs[level]! : Math.round(u.base! * u.growth! ** level);
}

/** Hatch and grow times shrink by the Quick Hatch levels (never below 20% of the base). */
export const quickFactor = (s: State): number => Math.max(0.2, 1 - (upgrade("quick").pct ?? 0) * (s.up.quick ?? 0));
export const hatchTicks = (s: State, sp: string): number => Math.round(sec(species(sp).hatch) * quickFactor(s));
export const growTicks = (s: State, sp: string): number => Math.round(sec(species(sp).grow) * quickFactor(s));

export const marketing = (s: State): number => (upgrade("marketing").pct ?? 0) * (s.up.marketing ?? 0);
export const arrivalTicks = (s: State): number => sec(CFG.customers.intervals[Math.min(s.up.counter ?? 0, CFG.customers.intervals.length - 1)]!);
export const assistTicks = (s: State): number => { const l = s.up.assistant ?? 0; return l > 0 ? sec(upgrade("assistant").every![l - 1]!) : 0; };

/** Decor: each spot's current look gives its mood bonus; the sum is the shop's mood bonus on prices. */
export function mood(s: State): number {
  let m = 0;
  for (const sp of SPOTS) { const l = s.decor[sp.id] ?? 0; m += l === 1 ? CFG.decor.moodMid : l === 2 ? CFG.decor.moodTop : 0; }
  return Math.round(m * 1000) / 1000;
}
/** A "mood tier" is 6% of mood (one top look): customers wait 10% longer per tier. */
export const moodTier = (s: State): number => Math.floor(mood(s) / CFG.decor.moodTop + 1e-9);

export const unlocked = (s: State): string[] => SPECIES.filter((p) => p.unlock <= s.rep).map((p) => p.id);
export const requestable = (s: State): string[] => SPECIES.filter((p) => p.unlock <= s.rep && !p.mutationOnly).map((p) => p.id);

export function isMatch(c: Cust, p: Pet): boolean { return p.adult && p.sp === c.sp && (c.v === 0 || p.v === c.v); }

/** The price of one sale: base x variant x (1 + mood + marketing) x (1 + request bonus), then VIP and the 2x sales boost. The tip is added separately. */
export function salePrice(s: State, c: Cust, p: Pet): number {
  const base = species(p.sp).price * CFG.game.variantMult[p.v]!;
  const req = c.v > 0 && p.v === c.v ? CFG.game.requestVariantBonus : 0;
  let price = base * (1 + mood(s) + marketing(s)) * (1 + req);
  if (c.vip) price *= CFG.game.vipMult;
  if (s.tick < s.doubleUntil) price *= 2;
  return Math.round(price);
}

/** Money value of a pet to a buyer, used to rank "best" pets (the Space shortcut and the Assistant). */
export const petValue = (p: Pet): number => species(p.sp).price * CFG.game.variantMult[p.v]!;

export const upgradeNames = (): string[] => UPGRADES.map((u) => u.id);
