import type { GameState } from "./types";

export function ageBuffs(state: GameState, dt: number): void {
  state.charmLeft = Math.max(0, state.charmLeft - dt);
  state.boostLeft = Math.max(0, state.boostLeft - dt);
  state.boostCool = Math.max(0, state.boostCool - dt);
  state.hatchCool = Math.max(0, state.hatchCool - dt);
}
