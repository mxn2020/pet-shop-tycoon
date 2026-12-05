import { CFG } from "../core/config";
import type { World } from "../sim/world";
import { daysBetween } from "./day";

const S = CFG.streak;

/** Count today in the login streak: the next day continues it, one missed day is forgiven, more resets it. Calling again the same day changes nothing. */
export function touchStreak(w: World, day: string): void {
  const st = w.s.streak;
  if (st.last === day) return;
  const gap = st.last ? daysBetween(st.last, day) : 99;
  st.count = gap >= 1 && gap <= 1 + S.graceDays ? st.count + 1 : 1;
  st.last = day;
}

/** Which of the 7 reward days the streak is on (1 to 7, then it starts again). */
export const streakDay = (w: World): number => ((Math.max(1, w.s.streak.count) - 1) % S.days.length) + 1;

export const streakReady = (w: World, day: string): boolean => w.s.streak.last === day && w.s.streak.claimedDay !== day;

/** Today's streak reward: minutes of income in coins, gems, and on day 7 a free Spotted pet (it waits for a free habitat if the shop is full). */
export function claimStreak(w: World, day: string): { coins: number; gems: number; pet: boolean } | null {
  if (!streakReady(w, day)) return null;
  const r = S.days[streakDay(w) - 1]!, coins = Math.round(Math.max(w.s.ips, CFG.game.ips.minIps) * r.min * 60);
  w.s.streak.claimedDay = day; w.s.coins += coins; w.s.gems += r.gems;
  const sp = (r as { pet?: string }).pet;
  if (sp && !w.addPet(sp, 1, true)) w.s.pendingPets++;
  return { coins, gems: r.gems, pet: !!sp };
}
