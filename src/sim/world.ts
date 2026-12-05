import { CFG, sec, tierOf } from "../core/config";
import { Rng } from "../core/rng";
import { growTicks, habitats, hatchSlots, hatchTicks } from "./economy";
import { applyCmd } from "./commands";
import { advance, step } from "./step";
import type { Cmd, Ev, Pet, Result, State } from "./types";

/** The whole shop as a pure simulation: 10 logic ticks a second, a seeded random generator, and a command API. No drawing, no DOM, no clock: speed is more ticks, never bigger ones. */
export class World {
  s: State;
  rng: Rng;
  events: Ev[] = [];

  constructor(state?: State, seed = 1234567) {
    this.s = state ?? World.fresh(seed);
    this.rng = new Rng(this.s.rng);
  }

  static fresh(seed: number): State {
    const st = CFG.game.start;
    const s: State = {
      coins: st.coins, gems: st.gems, rep: 1, repPaid: 1, up: {}, decor: {}, pets: [], eggs: [], dens: Array.from({ length: 3 }, () => ({ a: -1, b: -1, t: 0, out: null })), custs: [],
      nextId: 1, tick: 0, rng: seed >>> 0, spawnIn: sec(CFG.game.firstCustomerSec), assistIn: 0, doubleUntil: 0, charmUntil: 0, market: {}, pendingPets: 0,
      stats: { sold: 0, hatched: 0, bred: 0, missed: 0, earned: 0, golden: 0, serveRun: 0, bestRun: 0 }, ipsBuckets: [], ipsCur: 0, ips: 0, index: [], indexDone: [],
      q: { date: "", ids: [], progress: {}, claimed: [], goal: 0, species: [], reward: 0 }, streak: { count: 0, last: "", claimedDay: "" }, day: "", tutorial: 1,
    };
    const w = new World(s, seed);
    for (const g of st.pets) for (let i = 0; i < g.n; i++) w.addPet(g.sp, 0, true);
    w.events = [];
    s.coins = st.coins; // the starting pets' Index entries are free
    return w.s;
  }

  emit(e: Ev): void { this.events.push(e); }
  step(): void { step(this); this.s.rng = this.rng.s; }
  /** Fast-forward (away from the game): eggs hatch, pets grow and cool down; no customers come and nothing is sold. */
  advance(ticks: number): void { advance(this, ticks); this.s.rng = this.rng.s; }
  apply(cmd: Cmd): Result { const r = applyCmd(this, cmd); this.s.rng = this.rng.s; return r; }

  get habitatCount(): number { return habitats(this.s); }
  get hatchCount(): number { return hatchSlots(this.s); }
  get denCount(): number { return 1 + (this.s.up.den ?? 0); }

  petById(id: number): Pet | undefined { return this.s.pets.find((p) => p.id === id); }

  freeHabitat(): number {
    const used = new Set(this.s.pets.map((p) => p.slot));
    for (let i = 0; i < habitats(this.s); i++) if (!used.has(i)) return i;
    return -1;
  }
  freeHatchery(): number {
    const used = new Set(this.s.eggs.map((e) => e.slot));
    for (let i = 0; i < hatchSlots(this.s); i++) if (!used.has(i)) return i;
    return -1;
  }

  /** Put a pet in the first free habitat; null when the shop is full. Finding a new variant for the first time pays the Index reward. */
  addPet(sp: string, v: number, adult: boolean): Pet | null {
    const slot = this.freeHabitat();
    if (slot < 0) return null;
    const p: Pet = { id: this.s.nextId++, sp, v, adult, t: adult ? 0 : growTicks(this.s, sp), cd: 0, slot, den: -1 };
    this.s.pets.push(p);
    this.discover(sp, v);
    this.emit({ k: "pet", sp, v, id: p.id, slot });
    return p;
  }

  discover(sp: string, v: number): void {
    const key = `${sp}:${v}`, s = this.s;
    if (s.index.includes(key)) return;
    s.index.push(key);
    s.coins += CFG.game.index.coinsPerSpecies * tierOf(sp);
    this.emit({ k: "discover", sp, v });
    if ([0, 1, 2].every((x) => s.index.includes(`${sp}:${x}`)) && !s.indexDone.includes(sp)) { s.indexDone.push(sp); s.gems += CFG.game.index.speciesGems; this.emit({ k: "complete", sp }); }
  }

  /** Turn an egg into a baby now (false when no habitat is free). */
  hatch(egg: { id: number }): boolean {
    const e = this.s.eggs.find((x) => x.id === egg.id);
    if (!e || this.freeHabitat() < 0) return false;
    this.s.eggs = this.s.eggs.filter((x) => x.id !== e.id);
    const p = this.addPet(e.sp, e.v, false)!;
    this.s.stats.hatched++;
    this.emit({ k: "hatched", sp: e.sp, v: e.v, id: p.id, slot: e.slot });
    return true;
  }

  eggTicks(sp: string): number { return hatchTicks(this.s, sp); }
}
