import type { GameState } from "../sim/types";
import { indexHtml, questHtml, rareHtml, repHtml, settingsHtml, welcomeHtml } from "./books";
import { decorHtml, marketHtml, upgradeHtml } from "./menus";

let sig = "";

export function paintPanel(state: GameState): void {
  const node = document.querySelector("#panel");
  if (!(node instanceof HTMLElement)) {
    return;
  }
  const next = signature(state);
  if (next === sig) {
    return;
  }
  sig = next;
  const html = render(state);
  node.hidden = html === "";
  node.innerHTML = html;
}

function render(state: GameState): string {
  if (state.showWelcome) {
    return welcomeHtml(state);
  }
  if (state.repPopup > 0) {
    return repHtml(state);
  }
  if (state.rarePopup !== "") {
    return rareHtml(state);
  }
  if (state.panel === "market") {
    return marketHtml(state);
  }
  if (state.panel === "upgrades") {
    return upgradeHtml(state);
  }
  if (state.panel === "decor") {
    return decorHtml(state);
  }
  if (state.panel === "index") {
    return indexHtml(state);
  }
  if (state.panel === "quests") {
    return questHtml(state);
  }
  if (state.panel === "settings") {
    return settingsHtml(state);
  }
  return "";
}

function signature(state: GameState): string {
  const quests = state.quests.map((quest) => `${quest.id}:${quest.have}:${quest.claimed}`).join(",");
  const ups = [
    state.upgrades.habitat,
    state.upgrades.den,
    state.upgrades.hatchery,
    state.upgrades.counter,
    state.upgrades.assistant,
    state.upgrades.quick,
    state.upgrades.marketing,
  ].join(",");
  return [
    state.panel,
    state.showWelcome ? "1" : "0",
    state.repPopup,
    state.rarePopup,
    state.coins,
    state.gems,
    state.sold,
    state.pets.length,
    state.eggs.length,
    state.customers.length,
    state.tutorial,
    state.resetArm ? "1" : "0",
    state.streak,
    state.confirm,
    quests,
    ups,
    JSON.stringify(state.decor),
    JSON.stringify(state.index),
  ].join("|");
}
