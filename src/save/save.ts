import { CFG, SPECIES, SPOTS, UPGRADES } from "../core/config";
import { World } from "../sim/world";
import type { Cust, Den, Egg, Pet, State } from "../sim/types";

export interface Settings { master: number; music: number; sfx: number; muted: boolean; lowFx: boolean }
export interface SaveData { version: number; savedAtMs: number; state: State; settings: Settings; flags: { tutorialDone: boolean; hintUp: boolean } }

export const SAVE_VERSION = 1;
const KEY = "pst.save";

export const defaultSettings = (): Settings => ({ master: CFG.audio.master, music: CFG.audio.music, sfx: CFG.audio.sfx, muted: false, lowFx: false });

/** Where the save lives. localStorage now; the CrazyGames data module later (Phase 3), behind the same two methods. */
export interface StorageProvider { read(key: string): string | null; write(key: string, value: string): void }
export class LocalStorageProvider implements StorageProvider {
  read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
  write(key: string, value: string): void { try { localStorage.setItem(key, value); } catch { /* private mode or full: the game still plays */ } }
}

/** migrations[n] turns a version n save into version n + 1. */
const migrations: Array<(d: Record<string, unknown>) => Record<string, unknown>> = [(d) => d];

const rec = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.map(rec) : []);
const num = (v: unknown, d = 0, max = 1e15): number => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : d);
const int = (v: unknown, d = 0, max = 1e9): number => Math.floor(num(v, d, max));
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const counts = (v: unknown, keys: string[], max: (k: string) => number): Record<string, number> => { const o: Record<string, number> = {}; for (const k of keys) { const n = int(rec(v)[k], 0, max(k)); if (n > 0) o[k] = n; } return o; };
const known = (sp: unknown): sp is string => typeof sp === "string" && SPECIES.some((p) => p.id === sp);

/** Rebuild a state from whatever was stored: wrong types are dropped, numbers are clamped, pets in impossible places are removed. */
export function sanitizeState(raw: unknown): State {
  const r = rec(raw), d = World.fresh(1), s: State = { ...d };
  s.coins = num(r.coins, d.coins); s.gems = int(r.gems); s.rep = Math.min(10, Math.max(1, int(r.rep, 1))); s.repPaid = Math.min(s.rep, Math.max(1, int(r.repPaid, 1)));
  s.up = counts(r.up, UPGRADES.map((u) => u.id), (k) => UPGRADES.find((u) => u.id === k)!.levels);
  s.decor = counts(r.decor, SPOTS.map((p) => p.id), () => 2);
  const slots = CFG.upgrades.habitatBase + (s.up.habitat ?? 0), used = new Set<number>();
  s.pets = arr(r.pets).filter((p) => known(p.sp)).map((p): Pet => ({ id: int(p.id), sp: p.sp as string, v: Math.min(2, int(p.v)), adult: p.adult === true, t: int(p.t), cd: int(p.cd), slot: int(p.slot, 0, 99), den: -1 }))
    .filter((p) => p.slot < slots && !used.has(p.slot) && !!used.add(p.slot));
  s.eggs = arr(r.eggs).filter((e) => known(e.sp)).map((e): Egg => ({ id: int(e.id), sp: e.sp as string, v: Math.min(2, int(e.v)), t: int(e.t), slot: int(e.slot, 0, 9), ready: e.ready === true })).slice(0, 3);
  const ids = new Set(s.pets.map((p) => p.id));
  s.dens = Array.from({ length: 3 }, (_, i): Den => {
    const o = rec(arr(r.dens)[i]), a = int(o.a, -1), b = int(o.b, -1), out = rec(o.out);
    const ok = (x: number): boolean => ids.has(x);
    const pair = ok(a) && ok(b) && a !== b;
    const den: Den = { a: pair ? a : -1, b: pair ? b : -1, t: pair ? int(o.t) : 0, out: known(out.sp) ? { sp: out.sp, v: Math.min(2, int(out.v)) } : null };
    if (pair) { s.pets.find((p) => p.id === a)!.den = i; s.pets.find((p) => p.id === b)!.den = i; }
    return den;
  });
  s.custs = arr(r.custs).filter((c) => known(c.sp)).slice(0, CFG.game.queue).map((c, i): Cust => ({ id: int(c.id), sp: c.sp as string, v: Math.min(2, int(c.v)), t: Math.max(1, int(c.t, 1)), max: Math.max(1, int(c.max, 1)), vip: c.vip === true, pos: i, look: int(c.look) }));
  const all = [...s.pets, ...s.eggs, ...s.custs].map((x) => x.id);
  s.nextId = Math.max(int(r.nextId, 1), ...all, 0) + 1;
  s.tick = int(r.tick, 0, 1e12); s.rng = int(r.rng, 1, 4294967295); s.spawnIn = int(r.spawnIn, 50); s.assistIn = int(r.assistIn); s.doubleUntil = int(r.doubleUntil, 0, 1e12); s.charmUntil = int(r.charmUntil, 0, 1e12);
  s.market = counts(r.market, SPECIES.map((p) => p.id), () => 1e12); s.pendingPets = int(r.pendingPets, 0, 20);
  const st = rec(r.stats);
  s.stats = { sold: int(st.sold), hatched: int(st.hatched), bred: int(st.bred), missed: int(st.missed), earned: num(st.earned), golden: int(st.golden), serveRun: int(st.serveRun), bestRun: int(st.bestRun) };
  s.ipsBuckets = (Array.isArray(r.ipsBuckets) ? r.ipsBuckets : []).map((x) => num(x)).slice(-CFG.game.ips.buckets); s.ipsCur = num(r.ipsCur); s.ips = num(r.ips);
  const ok = (k: string): boolean => { const [sp, v] = k.split(":"); return known(sp) && ["0", "1", "2"].includes(v ?? ""); };
  s.index = strs(r.index).filter(ok); s.indexDone = strs(r.indexDone).filter(known);
  const q = rec(r.q), sk = rec(r.streak);
  s.q = { date: str(q.date), ids: strs(q.ids), progress: counts(q.progress, strs(q.ids), () => 1e12), claimed: strs(q.claimed), goal: num(q.goal), species: strs(q.species), reward: num(q.reward) };
  s.streak = { count: int(sk.count, 0, 9999), last: str(sk.last), claimedDay: str(sk.claimedDay) };
  s.day = str(r.day); s.tutorial = Math.min(2, int(r.tutorial, 2));
  return s;
}

export class SaveService {
  data: SaveData;
  /** True when this is the very first visit (no save). */
  fresh = false;
  constructor(private store: StorageProvider = new LocalStorageProvider(), private now: () => number = () => Date.now()) { this.data = this.load(); }

  private blank(): SaveData { this.fresh = true; return { version: SAVE_VERSION, savedAtMs: 0, state: World.fresh((this.now() >>> 0) || 1), settings: defaultSettings(), flags: { tutorialDone: false, hintUp: false } }; }

  private load(): SaveData {
    const text = this.store.read(KEY);
    if (!text) return this.blank();
    try {
      let raw = JSON.parse(text) as Record<string, unknown>;
      if (typeof raw !== "object" || raw === null) throw new Error("not an object");
      let v = typeof raw.version === "number" ? raw.version : 0;
      if (v > SAVE_VERSION) this.store.write(`${KEY}.bak`, text); // a newer save: keep a copy, read what we know
      while (v < SAVE_VERSION) { raw = migrations[v]!(raw); v += 1; }
      const s = rec(raw.settings), f = rec(raw.flags), vol = (x: unknown, dd: number): number => Math.min(1, num(x, dd));
      const d = defaultSettings();
      return { version: SAVE_VERSION, savedAtMs: num(raw.savedAtMs, 0, 1e14), state: sanitizeState(raw.state), settings: { master: vol(s.master, d.master), music: vol(s.music, d.music), sfx: vol(s.sfx, d.sfx), muted: s.muted === true, lowFx: s.lowFx === true }, flags: { tutorialDone: f.tutorialDone === true, hintUp: f.hintUp === true } };
    } catch {
      this.store.write(`${KEY}.bak`, text); // damaged: keep the broken text aside and start fresh
      return this.blank();
    }
  }

  /** Write the save now (every 10 s, after a sale, purchase or hatch, tab hidden, page close). */
  save(): void { this.data.savedAtMs = this.now(); this.store.write(KEY, JSON.stringify(this.data)); }
  reset(): void { this.data = this.blank(); this.save(); }
}
