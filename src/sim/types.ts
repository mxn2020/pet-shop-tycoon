export const SAVE_VERSION = 1;

export type Variant = "normal" | "spotted" | "golden";

export type CoatRequest = "" | "spotted" | "golden";

export interface Pet {
  id: number;
  species: string;
  variant: Variant;
  stage: "baby" | "adult";
  left: number;
  cool: number;
  den: number;
  slot: number;
}

export interface Egg {
  id: number;
  species: string;
  variant: Variant;
  left: number;
}

export interface Den {
  a: number;
  b: number;
  left: number;
  hold: boolean;
}

export interface Customer {
  id: number;
  species: string;
  variant: CoatRequest;
  left: number;
  max: number;
  vip: boolean;
  tip: boolean;
}

export interface Quest {
  id: string;
  need: number;
  have: number;
  claimed: boolean;
  gems: number;
}

export interface DayStats {
  sold: number;
  hatched: number;
  bred: number;
  spotted: number;
  coins: number;
  upgrades: number;
  decor: number;
  clean: number;
  bestClean: number;
  kinds: string[];
  index: number;
}

export interface Levels {
  habitat: number;
  den: number;
  hatchery: number;
  counter: number;
  assistant: number;
  quick: number;
  marketing: number;
}

export interface GameState {
  version: number;
  coins: number;
  gems: number;
  sold: number;
  repPaid: number;
  pets: Pet[];
  eggs: Egg[];
  dens: Den[];
  nextId: number;
  nextCust: number;
  spawned: number;
  customers: Customer[];
  arriveIn: number;
  assistIn: number;
  upgrades: Levels;
  decor: Record<string, number>;
  index: Record<string, boolean>;
  indexGems: Record<string, boolean>;
  quests: Quest[];
  questDay: string;
  day: DayStats;
  streak: number;
  lastStreak: string;
  streakClaimed: string;
  grace: boolean;
  tutorial: number;
  savedAt: number;
  offlineCoins: number;
  showWelcome: boolean;
  ips: number;
  windowCoins: number;
  windowTime: number;
  charmLeft: number;
  marketAt: Record<string, number>;
  time: number;
  rng: number;
  toast: string;
  toastKey: string;
  toastUntil: number;
  panel: string;
  selected: number;
  confirm: number;
  mute: boolean;
  music: number;
  sfx: number;
  paused: boolean;
  live: boolean;
  repPopup: number;
  rarePopup: string;
  boostLeft: number;
  boostCool: number;
  boostCount: number;
  boostHour: number;
  hatchCool: number;
  resetArm: boolean;
  nowMs: number;
}
