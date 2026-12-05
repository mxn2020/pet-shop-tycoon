import game from "../../config/game.json";
import speciesJson from "../../config/species.json";
import genetics from "../../config/genetics.json";
import customers from "../../config/customers.json";
import upgrades from "../../config/upgrades.json";
import reputation from "../../config/reputation.json";
import decor from "../../config/decor.json";
import quests from "../../config/quests.json";
import streak from "../../config/streak.json";
import ads from "../../config/ads.json";
import audio from "../../config/audio.json";
import texts from "../../config/texts_en.json";

export interface Species { id: string; name: string; price: number; hatch: number; grow: number; cooldown: number; unlock: number; body: string; belly: string; kind: string; mutationOnly?: boolean }
export interface UpgradeDef { id: string; name: string; note: string; levels: number; base?: number; growth?: number; costs?: number[]; every?: number[]; pct?: number }
export interface Look { name: string; cost: number; minRep: number; c: string }
export interface SpotDef { id: string; name: string; looks: Look[] }
export interface QuestDef { id: string; text: string; kind: string; goal: number; gems: number }

/** Every number of the game lives in /config; it is imported once here. */
export const CFG = { game, genetics, customers, upgrades, reputation, decor, quests, streak, ads, audio };
export const SPECIES = speciesJson.species as Species[];
export const UPGRADES = upgrades.upgrades as UpgradeDef[];
export const SPOTS = decor.spots as SpotDef[];
export const QUESTS = quests.quests as QuestDef[];
export const TEXTS: Record<string, string> = texts;
export const TICK = game.tickHz;
export const sec = (s: number): number => Math.round(s * TICK);
export const species = (id: string): Species => SPECIES.find((s) => s.id === id)!;
export const tierOf = (id: string): number => SPECIES.findIndex((s) => s.id === id) + 1;
export const upgrade = (id: string): UpgradeDef => UPGRADES.find((u) => u.id === id)!;

/** Startup checks: a bad config fails loudly instead of playing wrong. */
export function validateConfig(): void {
  const bad = (m: string): never => { throw new Error(`config: ${m}`); };
  if (SPECIES.length !== 10) bad("expected 10 species");
  if (reputation.thresholds.length !== 10) bad("expected 10 reputation levels");
  if (SPOTS.length !== 6 || SPOTS.some((s) => s.looks.length !== 3)) bad("expected 6 decor spots with 3 looks");
  if (QUESTS.length < CFG.quests.perDay) bad("not enough quests");
  if (CFG.streak.days.length !== 7) bad("the streak needs 7 days");
  if (!TEXTS.title) bad("texts_en.json is missing");
  if (game.tickHz !== 10) bad("tickHz must be 10 (the fixed logic step)");
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let s = TEXTS[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
