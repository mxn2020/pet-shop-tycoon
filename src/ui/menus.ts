import { ads } from "../ads/service";
import { config } from "../sim/config";
import { fmt } from "../sim/format";
import { levelOf, repLevel, unlocked, upgradeCost } from "../sim/rules";
import { decorName, speciesName, upgradeName } from "../sim/text";
import type { GameState } from "../sim/types";

export function marketHtml(state: GameState): string {
  const rows = config.species.list.map((row) => {
    const open = row.market && unlocked(state, row.id);
    const cost = row.price * config.economy.marketMul;
    const label = `${speciesName(row.id)} ${fmt(cost)}`;
    if (!open) {
      return `<p>${speciesName(row.id)} ${config.texts.locked}</p>`;
    }
    return button("buy-pet", label, row.id);
  });
  return wrap(config.texts.market, rows.join(""));
}

export function upgradeHtml(state: GameState): string {
  const rows = config.upgrades.list.map((row) => {
    const level = levelOf(state, row.id);
    if (level >= row.max) {
      return `<p>${upgradeName(row.id)} ${config.texts.maxed}</p>`;
    }
    const cost = upgradeCost(row.id, level);
    return button("buy-upgrade", `${upgradeName(row.id)} ${fmt(cost)}`, row.id);
  });
  rows.push(button("warm", `${config.texts.warm} ${config.economy.eggWarmerGems}`));
  rows.push(button("hatch-all", `${config.texts.hatchAll} ${config.economy.hatchAllGems}`));
  rows.push(button("vip", `${config.texts.vip} ${config.economy.vipGems}`));
  rows.push(button("charm", `${config.texts.charm} ${config.economy.charmGems}`));
  rows.push(button("boost", config.texts.boost));
  for (const offer of config.ads.rewarded) {
    if (ads.canShowRewarded(offer.id)) {
      rows.push(button("rewarded", offer.id, offer.id));
    }
  }
  return wrap(config.texts.upgrades, rows.join(""));
}

export function decorHtml(state: GameState): string {
  const rows = config.decor.spots.map((spot) => {
    const tier = state.decor[spot.id] ?? 0;
    if (tier >= 2) {
      return `<p>${decorName(spot.id)} ${config.texts.maxed}</p>`;
    }
    const cost = tier === 0 ? spot.middle : spot.top;
    const locked = tier === 1 && repLevel(state.sold) < config.reputation.topDecorRep;
    if (locked) {
      return `<p>${decorName(spot.id)} ${config.texts.locked}</p>`;
    }
    return button("buy-decor", `${decorName(spot.id)} ${fmt(cost)}`, spot.id);
  });
  return wrap(config.texts.decor, rows.join(""));
}

function wrap(title: string, body: string): string {
  return `<h2>${title}</h2>${body}<button type="button" data-act="close">${config.texts.close}</button>`;
}

function button(act: string, label: string, id = ""): string {
  return `<button type="button" data-act="${act}" data-id="${id}">${label}</button>`;
}
