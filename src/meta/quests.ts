import { CFG, QUESTS, type QuestDef } from "../core/config";
import { dayNumber } from "../core/format";
import { Rng } from "../core/rng";
import type { Ev } from "../sim/types";
import type { World } from "../sim/world";

const Q = CFG.quests;
const minIps = (w: World): number => Math.max(w.s.ips, CFG.game.ips.minIps);

/** A new day: 3 quests of the 10, picked with a date-seeded generator (the same day gives the same quests). Income-based goals use the income now. */
export function ensureQuests(w: World, day: string): void {
  const q = w.s.q;
  if (q.date === day) return;
  const rng = new Rng(dayNumber(day)), pool = [...QUESTS], ids: string[] = [];
  while (ids.length < Q.perDay && pool.length) ids.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]!.id);
  w.s.q = { date: day, ids, progress: {}, claimed: [], species: [], goal: Math.ceil(minIps(w) * Q.incomeMinutes * 60), reward: Math.ceil(minIps(w) * Q.rewardMinutes * 60) };
}

export const goalOf = (w: World, d: QuestDef): number => (d.kind === "earn" ? w.s.q.goal : d.goal);

/** Count what happened this tick toward today's quests. */
export function countQuests(w: World, evs: Ev[]): void {
  const q = w.s.q;
  const add = (kind: string, n: number, mode: "sum" | "max" = "sum"): void => {
    for (const id of q.ids) {
      const d = QUESTS.find((x) => x.id === id);
      if (!d || d.kind !== kind) continue;
      q.progress[id] = Math.min(goalOf(w, d), mode === "max" ? Math.max(q.progress[id] ?? 0, n) : (q.progress[id] ?? 0) + n);
    }
  };
  for (const e of evs) {
    if (e.k === "sold") {
      add("sell", 1); add("earn", e.price ?? 0); add("streak", w.s.stats.serveRun, "max");
      if (e.v === 1) add("spotted", 1);
      if (e.sp && !q.species.includes(e.sp)) { q.species.push(e.sp); add("species", q.species.length, "max"); }
    } else if (e.k === "hatched") add("hatch", 1);
    else if (e.k === "bred") add("breed", 1);
    else if (e.k === "upgrade") add("upgrade", 1);
    else if (e.k === "decor") add("decor", 1);
    else if (e.k === "discover") add("index", 1);
  }
}
export function questDone(w: World, id: string): boolean {
  const d = QUESTS.find((x) => x.id === id);
  return !!d && (w.s.q.progress[id] ?? 0) >= goalOf(w, d);
}

/** Claim a finished quest once: coins worth 5 minutes of income and its gems. */
export function claimQuest(w: World, id: string): boolean {
  const d = QUESTS.find((x) => x.id === id), q = w.s.q;
  if (!d || !q.ids.includes(id) || q.claimed.includes(id) || !questDone(w, id)) return false;
  q.claimed.push(id); w.s.coins += q.reward; w.s.gems += d.gems;
  return true;
}
