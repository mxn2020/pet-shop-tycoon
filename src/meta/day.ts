import { dayKey } from "../core/format";
import type { State } from "../sim/types";

/** "Today", but never earlier than a day already seen: moving the system clock backward cannot reopen a claimed day. */
export function today(s: State, nowMs: number): string {
  const key = dayKey(nowMs);
  if (key > s.day) s.day = key;
  return s.day;
}

/** Whole days from one YYYY-MM-DD key to another (b - a). */
export function daysBetween(a: string, b: string): number {
  const p = (k: string): number => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y!, (m ?? 1) - 1, d ?? 1) / 86400000; };
  return Math.round(p(b) - p(a));
}
