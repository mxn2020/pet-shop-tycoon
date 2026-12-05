/** An "average player" that plays the real simulation: sells to waiting customers after a reaction delay, breeds, buys upgrades and decor greedily. Used by sim-report and check. */
import { SPECIES, SPOTS, UPGRADES, species } from "../src/core/config";
import { habitats, isMatch, petValue, requestable, upgradeCost } from "../src/sim/economy";
import { World } from "../src/sim/world";

export interface BotOpts { reaction: number; hamsterOnly?: boolean; buys?: boolean }
export interface Mile { name: string; at: number }

/** The order a sensible player saves up in: more room and supply first, speed and the Assistant next, price boosts later. */
const PLAN = ["habitat", "den", "hatchery", "counter", "habitat", "assistant", "habitat", "counter", "quick", "habitat", "hatchery", "den", "marketing", "quick", "assistant", "habitat", "counter", "marketing", "quick", "assistant", "habitat", "counter", "marketing", "quick", "assistant", "habitat", "habitat", "marketing", "counter", "marketing", "quick"];

/** The next thing the player saves for (an upgrade level), or null when all are bought. */
function nextUpgrade(w: World): { run: () => boolean; cost: number } | null {
  const s = w.s, seen: Record<string, number> = {};
  let id: string | undefined;
  for (const x of PLAN) { seen[x] = (seen[x] ?? 0) + 1; if (seen[x]! > (s.up[x] ?? 0) && (s.up[x] ?? 0) < UPGRADES.find((u) => u.id === x)!.levels) { id = x; break; } }
  id ??= UPGRADES.find((u) => (s.up[u.id] ?? 0) < u.levels)?.id;
  if (!id) return null;
  // a player does not sit on 300 coins waiting for a 2,800 coin goal while something useful costs a tenth of that
  const open = UPGRADES.filter((u) => (s.up[u.id] ?? 0) < u.levels).map((u) => ({ id: u.id, cost: upgradeCost(u.id, s.up[u.id] ?? 0) })).sort((a, b) => a.cost - b.cost);
  if (open[0] && upgradeCost(id, s.up[id] ?? 0) > open[0].cost * 3) id = open[0].id;
  return { cost: upgradeCost(id, s.up[id] ?? 0), run: () => w.apply({ c: "upgrade", id }).ok };
}

function cheapestDecor(w: World): { run: () => boolean; cost: number } | null {
  const s = w.s;
  let best: { run: () => boolean; cost: number } | null = null;
  for (const sp of SPOTS) { const cur = s.decor[sp.id] ?? 0, l = sp.looks[cur + 1]; if (l && s.rep >= l.minRep && (!best || l.cost < best.cost)) best = { cost: l.cost, run: () => w.apply({ c: "decor", spot: sp.id, look: cur + 1 }).ok }; }
  return best;
}

export function runBot(w: World, seconds: number, o: BotOpts, marks: Mile[] = []): Mile[] {
  const s = w.s;
  const mark = (name: string): void => { if (!marks.some((m) => m.name === name)) marks.push({ name, at: s.tick / 10 }); };
  for (let t = 0; t < seconds * 10; t++) {
    w.step();
    for (const e of w.events.splice(0)) { if (e.k === "sold") mark(`sale ${Math.min(s.stats.sold, 6)}`); if (e.k === "hatched") mark("first hatch"); if (e.k === "dragon" || (e.k === "egg" && e.sp === "dragonling")) mark("dragonling egg"); if (e.k === "discover" && e.v === 1) mark("first Spotted"); }
    if (t % 10 !== 9) continue;
    for (const c of [...s.custs]) {
      if (c.max - c.t < o.reaction * 10) continue;
      if (o.hamsterOnly && c.sp !== "hamster") continue;
      const pets = s.pets.filter((p) => isMatch(c, p) && p.den < 0).sort((a, b) => petValue(a) - petValue(b));
      const pick = pets[0], stock = s.pets.filter((p) => p.sp === c.sp).length; // a player keeps breeders: sell only the third pet of a kind
      const hurry = c.t < c.max * 0.4 || w.freeHabitat() < 0 || s.eggs.some((e) => e.ready);
      if (pick && (stock >= 3 || hurry)) w.apply({ c: "sell", customer: c.id, pet: pick.id });
    }
    const di = s.dens.findIndex((d, i) => i < w.denCount && d.a < 0 && !d.out);
    if (di >= 0) {
      // breed the kind the shop is shortest of (a customer's weight / what is in stock), the way a player fills the gaps
      const kinds = o.hamsterOnly ? ["hamster"] : requestable(s).sort((a, b) => (s.pets.filter((p) => p.sp === a).length + 1) / (1 / species(a).price ** 0.5) - (s.pets.filter((p) => p.sp === b).length + 1) / (1 / species(b).price ** 0.5));
      for (const k of kinds) {
        const free = s.pets.filter((p) => p.adult && p.sp === k && p.den < 0 && p.cd <= 0), stock = s.pets.filter((p) => p.sp === k).length + s.eggs.filter((e) => e.sp === k).length;
        if (free.length >= 2 && stock < 5) { w.apply({ c: "pair", den: di, pet: free[0]!.id }); w.apply({ c: "pair", den: di, pet: free[1]!.id }); break; }
      }
    }
    const nextCost = nextUpgrade(w)?.cost ?? 0;
    if (!o.hamsterOnly && o.buys !== false) for (const c of s.custs) {
      const k = c.sp, have = s.pets.filter((p) => p.sp === k).length + s.eggs.filter((e) => e.sp === k).length;
      const reserve = s.pets.length < 3 ? 0 : Math.min(nextCost * 0.5, 150);
      if (have < 2 && s.coins >= species(k).price * 2 + reserve && w.freeHabitat() >= 0) { w.apply({ c: "buyPet", sp: k }); break; }
    }
    const next = nextUpgrade(w);
    if (next && s.coins >= next.cost) next.run();
    const d = cheapestDecor(w);
    if (d && s.coins >= d.cost + (next?.cost ?? 0) * 0.5 + 30) d.run();
    mark(`rep ${s.rep}`);
    if (s.pets.some((p) => p.sp === "dragonling")) mark("dragonling owned");
    if (SPOTS.every((p) => (s.decor[p.id] ?? 0) === 2)) mark("all decor");
    if (Object.keys(s.up).length >= 1) mark("first upgrade");
    if ((s.up.assistant ?? 0) >= 1) mark("assistant 1");
    if ((s.up.counter ?? 0) >= 1) mark("counter 1");
    if ((s.up.den ?? 0) >= 1) mark("den 2");
    if (habitats(s) >= 8) mark("8 habitats");
    if (SPOTS.filter((p) => (s.decor[p.id] ?? 0) > 0).length >= 3) mark("3 decor");
    if (SPECIES.some((p) => p.id === "turtle") && s.pets.some((p) => p.sp === "turtle")) mark("turtle owned");
  }
  return marks;
}
