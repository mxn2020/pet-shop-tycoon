import { config } from "./config";
import { discover } from "./indexBook";
import { makeAdult } from "./pets";
import { emptyDay, ensureQuests } from "./quests";
import { SAVE_VERSION, type GameState } from "./types";

export function createGame(now: number): GameState {
  const state = blank(now);
  const count = config.economy.startAdults;
  for (let i = 0; i < count; i += 1) {
    const pet = makeAdult(state, config.economy.startSpecies, "normal");
    state.pets.push(pet);
    discover(state, pet.species, "normal", false);
  }
  for (let i = 0; i < config.economy.startDens; i += 1) {
    state.dens.push({ a: 0, b: 0, left: 0, hold: false });
  }
  ensureQuests(state, now);
  return state;
}

function blank(now: number): GameState {
  return {
    version: SAVE_VERSION,
    coins: config.economy.startCoins,
    gems: config.economy.startGems,
    sold: 0,
    repPaid: 1,
    pets: [],
    eggs: [],
    dens: [],
    nextId: 0,
    nextCust: 0,
    spawned: 0,
    customers: [],
    arriveIn: config.customers.firstArrival,
    assistIn: 0,
    upgrades: {
      habitat: 0,
      den: 0,
      hatchery: 0,
      counter: 0,
      assistant: 0,
      quick: 0,
      marketing: 0,
    },
    decor: {},
    index: {},
    indexGems: {},
    quests: [],
    questDay: "",
    day: emptyDay(),
    streak: 0,
    lastStreak: "",
    streakClaimed: "",
    grace: true,
    tutorial: 0,
    savedAt: now,
    offlineCoins: 0,
    showWelcome: false,
    ips: 0,
    windowCoins: 0,
    windowTime: 0,
    charmLeft: 0,
    marketAt: {},
    time: 0,
    rng: (now >>> 0) || 1,
    toast: "",
    toastKey: "",
    toastUntil: 0,
    panel: "",
    selected: 0,
    confirm: 0,
    mute: false,
    music: 0.5,
    sfx: 0.6,
    paused: false,
    live: true,
    repPopup: 0,
    rarePopup: "",
    boostLeft: 0,
    boostCool: 0,
    boostCount: 0,
    boostHour: 0,
    hatchCool: 0,
    resetArm: false,
    nowMs: now,
  };
}
