import { config, speciesById } from "./config";
import { discover } from "./indexBook";
import { habitatSlots, timeScale } from "./rules";
import { say } from "./text";
import type { Egg, GameState, Pet, Variant } from "./types";

export function takeId(state: GameState): number {
  state.nextId += 1;
  return state.nextId;
}

export function takeSlot(state: GameState): number {
  const used = new Set(state.pets.map((pet) => pet.slot));
  const max = Math.max(habitatSlots(state), state.pets.length + 1);
  for (let i = 0; i < max; i += 1) {
    if (!used.has(i)) {
      return i;
    }
  }
  return state.pets.length;
}

export function makeAdult(state: GameState, species: string, variant: Variant): Pet {
  return {
    id: takeId(state),
    species,
    variant,
    stage: "adult",
    left: 0,
    cool: 0,
    den: -1,
    slot: takeSlot(state),
  };
}

export function makeBaby(state: GameState, species: string, variant: Variant): Pet {
  const spec = speciesById(species);
  const grow = spec ? spec.grow : 20;
  return {
    id: takeId(state),
    species,
    variant,
    stage: "baby",
    left: grow,
    cool: 0,
    den: -1,
    slot: takeSlot(state),
  };
}

export function agePets(state: GameState, dt: number): void {
  const scale = timeScale(state);
  for (const pet of state.pets) {
    if (pet.cool > 0) {
      pet.cool -= dt;
    }
    if (pet.stage !== "baby") {
      continue;
    }
    pet.left -= dt / scale;
    if (pet.left <= 0) {
      pet.left = 0;
      pet.stage = "adult";
    }
  }
}

export function ageEggs(state: GameState, dt: number): void {
  const scale = timeScale(state);
  for (const egg of state.eggs) {
    egg.left -= dt / scale;
  }
  const remain: Egg[] = [];
  for (const egg of state.eggs) {
    if (egg.left > 0 || state.pets.length >= habitatSlots(state)) {
      if (egg.left < 0) {
        egg.left = 0;
      }
      remain.push(egg);
      continue;
    }
    const pet = makeBaby(state, egg.species, egg.variant);
    state.pets.push(pet);
    discover(state, egg.species, egg.variant, true);
    state.day.hatched += 1;
    say(state, "hatched");
    if (egg.variant === "golden" || egg.species === config.genetics.dragonId) {
      state.rarePopup = egg.species;
      say(state, "rare");
    }
  }
  state.eggs = remain;
}
