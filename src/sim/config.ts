import ads from "../../config/ads.json";
import audio from "../../config/audio.json";
import customers from "../../config/customers.json";
import decor from "../../config/decor.json";
import economy from "../../config/economy.json";
import genetics from "../../config/genetics.json";
import layout from "../../config/layout.json";
import palette from "../../config/palette.json";
import quests from "../../config/quests.json";
import reputation from "../../config/reputation.json";
import species from "../../config/species.json";
import texts from "../../config/texts_en.json";
import upgrades from "../../config/upgrades.json";

export const config = {
  ads,
  audio,
  customers,
  decor,
  economy,
  genetics,
  layout,
  palette,
  quests,
  reputation,
  species,
  texts,
  upgrades,
};

export type SpeciesRow = (typeof species.list)[number];

export type UpgradeRow = (typeof upgrades.list)[number];

export function speciesById(id: string): SpeciesRow | undefined {
  return species.list.find((row) => row.id === id);
}

export function speciesByTier(tier: number): SpeciesRow | undefined {
  return species.list.find((row) => row.tier === tier);
}

export function upgradeById(id: string): UpgradeRow | undefined {
  return upgrades.list.find((row) => row.id === id);
}
