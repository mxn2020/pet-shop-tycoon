import { config, speciesById } from "./config";
import { pickPair, rollSpecies, rollVariant } from "./genes";
import { takeId } from "./pets";
import { hatchSlots } from "./rules";
import { say } from "./text";
import type { Den, Egg, GameState, Pet } from "./types";

export function breedBest(state: GameState): boolean {
  const denIndex = state.dens.findIndex((den) => den.a === 0);
  const den = state.dens[denIndex];
  if (!den || denIndex < 0) {
    say(state, "full");
    return false;
  }
  const ready = state.pets.filter((pet) => pet.stage === "adult" && pet.cool <= 0 && pet.den < 0);
  const pair = pickPair(ready);
  if (!pair) {
    say(state, "need");
    return false;
  }
  den.a = pair.a.id;
  den.b = pair.b.id;
  den.left = config.genetics.denSeconds;
  den.hold = false;
  pair.a.den = denIndex;
  pair.b.den = denIndex;
  say(state, "bred");
  return true;
}

export function ageDens(state: GameState, dt: number): void {
  for (const den of state.dens) {
    if (den.a === 0) {
      continue;
    }
    if (!den.hold) {
      den.left -= dt;
    }
    if (den.left > 0) {
      continue;
    }
    den.left = 0;
    if (state.eggs.length >= hatchSlots(state)) {
      den.hold = true;
      continue;
    }
    finishDen(state, den);
  }
}

function finishDen(state: GameState, den: Den): void {
  const a = state.pets.find((pet) => pet.id === den.a);
  const b = state.pets.find((pet) => pet.id === den.b);
  den.a = 0;
  den.b = 0;
  den.hold = false;
  den.left = 0;
  if (!a || !b) {
    return;
  }
  a.den = -1;
  b.den = -1;
  a.cool = coolOf(a.species);
  b.cool = coolOf(b.species);
  state.eggs.push(rollEgg(state, a, b));
  state.day.bred += 1;
  if (state.tutorial === 0) {
    state.tutorial = 1;
  }
}

function coolOf(id: string): number {
  const spec = speciesById(id);
  if (spec) {
    return spec.cooldown;
  }
  const first = config.species.list[0];
  if (first) {
    return first.cooldown;
  }
  return config.genetics.denSeconds;
}

function rollEgg(state: GameState, a: Pet, b: Pet): Egg {
  const spec = speciesById(rollSpecies(state, a, b));
  const fallback = config.species.list[0];
  const hatch = spec ? spec.hatch : fallback.hatch;
  return {
    id: takeId(state),
    species: spec ? spec.id : a.species,
    variant: rollVariant(state, a, b),
    left: hatch,
  };
}
