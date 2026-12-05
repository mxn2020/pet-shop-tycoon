import { ageBuffs } from "./buffs";
import { ageDens } from "./breed";
import { config } from "./config";
import { ageCustomers } from "./customers";
import { ageEggs, agePets } from "./pets";
import { syncQuests } from "./quests";
import { assistantTick } from "./sales";
import type { GameState } from "./types";

export function step(state: GameState, dt: number): void {
  if (dt <= 0) {
    return;
  }
  state.time += dt;
  agePets(state, dt);
  ageDens(state, dt);
  ageEggs(state, dt);
  ageBuffs(state, dt);
  if (state.live) {
    ageCustomers(state, dt);
    assistantTick(state, dt);
    trackIps(state, dt);
  }
  syncQuests(state);
}

function trackIps(state: GameState, dt: number): void {
  const cap = config.economy.earnWindow;
  state.windowTime += dt;
  if (state.windowTime > cap) {
    const keep = cap / state.windowTime;
    state.windowCoins *= keep;
    state.windowTime = cap;
  }
  if (state.windowTime > 1) {
    state.ips = state.windowCoins / state.windowTime;
  }
}
