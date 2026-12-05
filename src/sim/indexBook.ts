import { config, speciesById } from "./config";
import type { GameState, Variant } from "./types";

const coats: Variant[] = ["normal", "spotted", "golden"];

export function discover(state: GameState, species: string, variant: Variant, pay: boolean): void {
  const key = `${species}:${variant}`;
  if (state.index[key]) {
    return;
  }
  state.index[key] = true;
  if (!pay) {
    return;
  }
  const spec = speciesById(species);
  const tier = spec ? spec.tier : 1;
  state.coins += config.economy.indexCoinsPerTier * tier;
  state.day.index += 1;
  const complete = coats.every((coat) => state.index[`${species}:${coat}`]);
  if (complete && !state.indexGems[species]) {
    state.indexGems[species] = true;
    state.gems += config.economy.indexGems;
  }
}
