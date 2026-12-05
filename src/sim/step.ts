import { CFG, TICK, sec, species } from "../core/config";
import { arrivalTicks, assistTicks, isMatch, moodTier, petValue, requestable } from "./economy";
import { eggFor } from "./genetics";
import { sellPet } from "./commands";
import type { Cust } from "./types";
import type { World } from "./world";

/** One logic tick (a tenth of a second). `offline` skips everything about customers. */
export function step(w: World, offline = false): void {
  const s = w.s;
  s.tick++;
  for (const p of s.pets) {
    if (!p.adult) { if (--p.t <= 0) { p.adult = true; p.t = 0; w.emit({ k: "grown", sp: p.sp, id: p.id }); } } else if (p.cd > 0) p.cd--;
  }
  for (const e of s.eggs) { if (e.t > 0) e.t--; if (e.t <= 0) { e.ready = true; } }
  for (const e of [...s.eggs]) if (e.ready) w.hatch(e);
  s.dens.forEach((d, i) => denTick(w, d, i));
  if (s.pendingPets > 0 && w.freeHabitat() >= 0) { s.pendingPets--; w.addPet((CFG.streak.days[6] as { pet?: string }).pet ?? "bunny", 1, true); }
  rescue(w);
  const bucket = Math.round(CFG.game.ips.bucketSec * TICK);
  if (!offline && s.tick % bucket === 0) {
    s.ipsBuckets.push(s.ipsCur); s.ipsCur = 0;
    if (s.ipsBuckets.length > CFG.game.ips.buckets) s.ipsBuckets.shift();
    s.ips = s.ipsBuckets.reduce((a, b) => a + b, 0) / (s.ipsBuckets.length * CFG.game.ips.bucketSec);
  }
  if (offline) return;
  customers(w);
  const every = assistTicks(s);
  if (every > 0 && --s.assistIn <= 0) { s.assistIn = every; assist(w); }
}

/** A shop can never get stuck: with fewer than two pets (or eggs on the way) and too few coins to buy a pair, a Hamster arrives as a gift. */
function rescue(w: World): void {
  const s = w.s, living = s.pets.length + s.eggs.length + s.dens.filter((d) => d.out).length;
  if (living < 2 && s.coins < species("hamster").price * CFG.game.market.mult * (2 - living)) w.addPet("hamster", 0, true);
}

/** Fast-forward `ticks` ticks away from the game. */
export function advance(w: World, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(w, true);
  w.events = [];
}

function denTick(w: World, d: { a: number; b: number; t: number; out: { sp: string; v: number } | null }, index: number): void {
  const s = w.s;
  if (d.a >= 0 && d.b >= 0 && d.out === null && --d.t <= 0) {
    const a = w.petById(d.a), b = w.petById(d.b);
    if (a && b) {
      d.out = eggFor(a, b, s.rep, s.tick < s.charmUntil, w.rng);
      a.cd = sec(species(a.sp).cooldown); b.cd = sec(species(b.sp).cooldown); a.den = -1; b.den = -1;
      s.stats.bred++;
      w.emit({ k: "bred", sp: d.out.sp, v: d.out.v, slot: index });
    }
    d.a = -1; d.b = -1;
  }
  if (d.out) {
    const slot = w.freeHatchery();
    if (slot >= 0) {
      const id = s.nextId++;
      s.eggs.push({ id, sp: d.out.sp, v: d.out.v, t: w.eggTicks(d.out.sp), slot, ready: false });
      w.emit({ k: "egg", sp: d.out.sp, v: d.out.v, id, slot });
      d.out = null;
    }
  }
}

/** Pick a species by weights proportional to 1 / sqrt(price) among the unlocked, requestable ones; 10% also want a variant. */
export function newCustomer(w: World, vip = false, forceSp?: string): Cust {
  const s = w.s, ids = requestable(s);
  const weights = ids.map((id) => 1 / species(id).price ** CFG.customers.weightPower);
  const sp = forceSp ?? ids[w.rng.pick(weights)]!;
  const v = forceSp || !w.rng.chance(CFG.game.variantRequestChance) ? 0 : w.rng.chance(0.85) ? 1 : 2;
  const max = sec(vip ? CFG.game.vipPatienceSec : CFG.game.patienceSec) * (vip ? 1 : 1 + CFG.game.patiencePerMoodTier * moodTier(s));
  const taken = new Set(s.custs.map((c) => c.pos));
  let pos = 0; while (taken.has(pos)) pos++;
  const c: Cust = { id: s.nextId++, sp, v, t: Math.round(max), max: Math.round(max), vip, pos, look: Math.floor(w.rng.next() * CFG.customers.bodies) * 100 + Math.floor(w.rng.next() * CFG.customers.outfits) };
  s.custs.push(c);
  w.emit({ k: "spawn", sp, v, id: c.id, vip });
  return c;
}

function customers(w: World): void {
  const s = w.s;
  for (const c of [...s.custs]) {
    if (--c.t <= 0) {
      s.custs = s.custs.filter((x) => x.id !== c.id);
      s.stats.missed++; s.stats.serveRun = 0;
      w.emit({ k: "missed", sp: c.sp, id: c.id, n: c.pos });
    }
  }
  if (s.spawnIn > 0) s.spawnIn--;
  if (s.spawnIn <= 0 && s.custs.length < CFG.game.queue) {
    if (s.tutorial === 1) { newCustomer(w, false, "hamster"); s.tutorial = 2; } else newCustomer(w);
    s.spawnIn = arrivalTicks(s);
  }
}

/** The Assistant sells the best matching adult (never one in a den) to the first customer it can serve. */
function assist(w: World): void {
  const s = w.s;
  for (const c of [...s.custs].sort((a, b) => a.pos - b.pos)) {
    const pets = s.pets.filter((p) => isMatch(c, p) && p.den < 0).sort((a, b) => petValue(b) - petValue(a));
    if (pets[0]) { sellPet(w, c, pets[0], true); return; }
  }
}
