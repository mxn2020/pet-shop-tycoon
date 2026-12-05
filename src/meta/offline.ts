import { CFG, TICK } from "../core/config";
import type { World } from "../sim/world";

export interface Away { seconds: number; earned: number }

/**
 * Time away: eggs and growth go on (up to a day), and sales are paid as ips x min(away, cap) x efficiency (half, or a quarter without the Assistant).
 * A negative difference (the clock moved back) is ignored. Returns the popup data when the player was away long enough, and has already paid it, so a reload cannot collect it twice.
 */
export function returnFromAway(w: World, savedAtMs: number, nowMs: number): Away | null {
  const O = CFG.game.offline, seconds = Math.max(0, (nowMs - savedAtMs) / 1000);
  if (seconds <= 0 || !savedAtMs) return null;
  w.advance(Math.floor(Math.min(seconds, O.growthCapSec) * TICK));
  if (seconds < O.minAwaySec) return null;
  const eff = (w.s.up.assistant ?? 0) > 0 ? O.eff : O.effNoAssistant;
  const earned = Math.floor(w.s.ips * Math.min(seconds, O.capSec) * eff);
  w.s.coins += earned; w.s.stats.earned += earned;
  return { seconds, earned };
}
