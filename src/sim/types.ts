/** The whole game state is plain data (JSON): the save is this object. Timers are in ticks (10 per second). */
export interface Pet { id: number; sp: string; v: number; adult: boolean; t: number; cd: number; slot: number; den: number }
export interface Egg { id: number; sp: string; v: number; t: number; slot: number; ready: boolean }
export interface Den { a: number; b: number; t: number; out: { sp: string; v: number } | null }
export interface Cust { id: number; sp: string; v: number; t: number; max: number; vip: boolean; pos: number; look: number }
export interface Stats { sold: number; hatched: number; bred: number; missed: number; earned: number; golden: number; serveRun: number; bestRun: number }
export interface QuestState { date: string; ids: string[]; progress: Record<string, number>; claimed: string[]; goal: number; species: string[]; reward: number }
export interface StreakState { count: number; last: string; claimedDay: string }

export interface State {
  coins: number; gems: number; rep: number; repPaid: number;
  up: Record<string, number>; decor: Record<string, number>;
  pets: Pet[]; eggs: Egg[]; dens: Den[]; custs: Cust[];
  nextId: number; tick: number; rng: number;
  spawnIn: number; assistIn: number; doubleUntil: number; charmUntil: number; market: Record<string, number>; pendingPets: number;
  stats: Stats; ipsBuckets: number[]; ipsCur: number; ips: number;
  index: string[]; indexDone: string[];
  q: QuestState; streak: StreakState; day: string; tutorial: number;
}

export type EvKind = "sold" | "missed" | "spawn" | "egg" | "hatched" | "grown" | "bred" | "upgrade" | "decor" | "rep" | "discover" | "complete" | "market" | "vip" | "golden" | "dragon" | "warm" | "pet" | "den";
/** What happened this tick: the view, the sound and the quest counters listen to these. */
export interface Ev { k: EvKind; sp?: string; v?: number; n?: number; id?: number; price?: number; tip?: boolean; vip?: boolean; auto?: boolean; slot?: number; what?: string }

export type Cmd =
  | { c: "sell"; customer: number; pet: number; auto?: boolean }
  | { c: "pair"; den: number; pet: number }
  | { c: "unpair"; den: number }
  | { c: "breedBest" }
  | { c: "buyPet"; sp: string }
  | { c: "upgrade"; id: string }
  | { c: "decor"; spot: string; look: number }
  | { c: "warm"; egg: number }
  | { c: "vip" }
  | { c: "vipFree" }
  | { c: "charm" }
  | { c: "instantAll" }
  | { c: "doubleSales" };

export interface Result { ok: boolean; reason?: string }
export const OK: Result = { ok: true };
export const no = (reason: string): Result => ({ ok: false, reason });
