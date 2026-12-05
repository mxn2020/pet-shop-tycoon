/** Short numbers for the HUD: 1,250 -> 1.25K, 3,400,000 -> 3.4M. Small numbers stay whole. */
export function num(n: number): string {
  if (n < 10000) return Math.floor(n).toLocaleString("en-US");
  const units = ["K", "M", "B", "T"];
  let v = n, i = -1;
  while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)}${units[i]}`;
}

/** 75 -> "1:15", 3700 -> "1:01:40". */
export function clock(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

/** "2 h 5 min" for the Welcome Back popup. */
export function away(totalSec: number): string {
  const h = Math.floor(totalSec / 3600), m = Math.floor((totalSec % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
}

/** The local calendar day as YYYY-MM-DD. */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A small integer from a day string (to seed the quest pick). */
export function dayNumber(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}
