import { ageBuffs } from "./buffs";
import { ageDens } from "./breed";
import { config } from "./config";
import { ageEggs, agePets } from "./pets";
import type { GameState } from "./types";

export function applyOffline(state: GameState, now: number): void {
  if (typeof state.savedAt !== "number") {
    return;
  }
  const delta = now - state.savedAt;
  if (!Number.isFinite(delta) || delta <= 0) {
    return;
  }
  const away = delta / 1000;
  const seconds = Math.min(config.economy.offlineCap, away);
  const eff = state.upgrades.assistant >= 1 ? config.economy.offlineAssist : config.economy.offlineNone;
  const coins = Math.floor(state.ips * seconds * eff);
  state.offlineCoins = coins;
  state.coins += coins;
  fastForward(state, seconds);
  if (away >= config.economy.offlineMin) {
    state.showWelcome = true;
  }
}

function fastForward(state: GameState, seconds: number): void {
  const was = state.live;
  state.live = false;
  let left = seconds;
  while (left > 0) {
    const dt = Math.min(1, left);
    state.time += dt;
    agePets(state, dt);
    ageDens(state, dt);
    ageEggs(state, dt);
    ageBuffs(state, dt);
    left -= dt;
  }
  state.live = was;
}
