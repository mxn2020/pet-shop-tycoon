import { config, speciesById } from "./config";
import { rand } from "./rng";
import { arrivalGap, moodTiers, unlocked } from "./rules";
import { say } from "./text";
import type { CoatRequest, Customer, GameState } from "./types";

export function ageCustomers(state: GameState, dt: number): void {
  state.arriveIn -= dt;
  if (state.arriveIn <= 0) {
    state.arriveIn = arrivalGap(state);
    if (state.customers.length < config.customers.queueMax) {
      spawnCustomer(state, false);
    }
  }
  const stay: Customer[] = [];
  for (const customer of state.customers) {
    customer.left -= dt;
    if (customer.left > 0) {
      stay.push(customer);
      continue;
    }
    state.day.clean = 0;
    if (state.selected === customer.id) {
      state.selected = 0;
    }
    say(state, "left");
  }
  state.customers = stay;
}

export function spawnCustomer(state: GameState, vip: boolean): void {
  const species = pickSpecies(state);
  const spec = speciesById(species);
  if (!spec) {
    return;
  }
  const variant = pickCoat(state);
  const tip = rand(state) < config.customers.tipChance;
  const base = vip ? config.customers.vipPatience : config.customers.patience;
  const patience = base * (1 + config.customers.patiencePerTier * moodTiers(state));
  state.nextCust += 1;
  state.spawned += 1;
  state.customers.push({
    id: state.nextCust,
    species: spec.id,
    variant,
    left: patience,
    max: patience,
    vip,
    tip,
  });
}

function pickSpecies(state: GameState): string {
  if (state.spawned === 0) {
    return config.customers.tutorialSpecies;
  }
  const options = config.species.list.filter((row) => unlocked(state, row.id));
  let total = 0;
  for (const row of options) {
    total += 1 / Math.sqrt(row.price);
  }
  let roll = rand(state) * total;
  for (const row of options) {
    roll -= 1 / Math.sqrt(row.price);
    if (roll <= 0) {
      return row.id;
    }
  }
  return options[0]?.id ?? config.economy.startSpecies;
}

function pickCoat(state: GameState): CoatRequest {
  if (rand(state) >= config.customers.variantRequest) {
    return "";
  }
  if (rand(state) < config.customers.spottedRequest) {
    return "spotted";
  }
  return "golden";
}
