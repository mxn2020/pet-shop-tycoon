import { config } from "./config";
import { assistGap, repLevel, salePrice } from "./rules";
import { say } from "./text";
import type { Customer, GameState, Pet } from "./types";

export function sell(state: GameState, custId: number, petId: number, assist: boolean): boolean {
  const customer = state.customers.find((row) => row.id === custId);
  const pet = state.pets.find((row) => row.id === petId);
  if (!customer || !pet) {
    return false;
  }
  if (!canSell(pet, customer)) {
    say(state, "need");
    return false;
  }
  if (!assist && isLastAdult(state, pet) && state.confirm !== pet.id) {
    state.confirm = pet.id;
    state.selected = customer.id;
    say(state, "confirm");
    return false;
  }
  paySale(state, pet, customer);
  state.pets = state.pets.filter((row) => row.id !== pet.id);
  state.customers = state.customers.filter((row) => row.id !== customer.id);
  if (state.selected === customer.id) {
    state.selected = 0;
  }
  state.confirm = 0;
  if (state.tutorial === 1) {
    state.tutorial = 2;
  }
  grantRep(state);
  say(state, "sold");
  return true;
}

export function sellBest(state: GameState, assist: boolean): boolean {
  const customer = chosen(state);
  if (!customer) {
    return false;
  }
  const pet = bestPet(state, customer);
  if (!pet) {
    say(state, "need");
    return false;
  }
  return sell(state, customer.id, pet.id, assist);
}

export function assistantTick(state: GameState, dt: number): void {
  const gap = assistGap(state);
  if (gap <= 0) {
    return;
  }
  state.assistIn -= dt;
  if (state.assistIn > 0) {
    return;
  }
  state.assistIn = gap;
  sellBest(state, true);
}

function canSell(pet: Pet, customer: Customer): boolean {
  if (pet.stage !== "adult" || pet.den >= 0) {
    return false;
  }
  if (pet.species !== customer.species) {
    return false;
  }
  if (customer.variant !== "" && customer.variant !== pet.variant) {
    return false;
  }
  return true;
}

function isLastAdult(state: GameState, pet: Pet): boolean {
  let count = 0;
  for (const other of state.pets) {
    if (other.species === pet.species && other.stage === "adult") {
      count += 1;
    }
  }
  return count <= 1;
}

function paySale(state: GameState, pet: Pet, customer: Customer): void {
  const price = salePrice(state, pet, customer);
  state.coins += price;
  state.day.coins += price;
  state.windowCoins += price;
  if (pet.variant === "golden") {
    state.gems += config.economy.goldenGems;
  }
  state.sold += 1;
  state.day.sold += 1;
  if (pet.variant === "spotted") {
    state.day.spotted += 1;
  }
  if (!state.day.kinds.includes(pet.species)) {
    state.day.kinds.push(pet.species);
  }
  state.day.clean += 1;
  if (state.day.clean > state.day.bestClean) {
    state.day.bestClean = state.day.clean;
  }
}

function chosen(state: GameState): Customer | undefined {
  const picked = state.customers.find((row) => row.id === state.selected);
  if (picked) {
    return picked;
  }
  return state.customers[0];
}

function bestPet(state: GameState, customer: Customer): Pet | undefined {
  let best: Pet | undefined;
  let price = -1;
  for (const pet of state.pets) {
    if (!canSell(pet, customer)) {
      continue;
    }
    const next = salePrice(state, pet, customer);
    if (next > price) {
      price = next;
      best = pet;
    }
  }
  return best;
}

function grantRep(state: GameState): void {
  const level = repLevel(state.sold);
  while (state.repPaid < level) {
    state.repPaid += 1;
    state.gems += config.reputation.gems;
    state.coins += config.reputation.coinsPerLevel * state.repPaid;
    state.repPopup = state.repPaid;
    say(state, "repUp");
  }
}
