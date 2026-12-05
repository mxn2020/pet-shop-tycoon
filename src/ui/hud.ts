import { config } from "../sim/config";
import { fmt } from "../sim/format";
import { repLevel } from "../sim/rules";
import { coatName, speciesName } from "../sim/text";
import type { GameState } from "../sim/types";

let queueSig = "";

export function mountHud(): void {
  const top = document.querySelector("#top");
  const bar = document.querySelector("#bar");
  if (!top || !bar) {
    return;
  }
  const t = config.texts;
  top.innerHTML = [
    `<span id="coins"></span>`,
    `<span id="gems"></span>`,
    `<span id="rep"></span>`,
    `<span id="ips"></span>`,
    `<span id="queue"></span>`,
  ].join("");
  bar.innerHTML = [
    button("breed", t.breed),
    button("sell", t.sell),
    button("panel", t.market, "market"),
    button("panel", t.upgrades, "upgrades"),
    button("panel", t.decor, "decor"),
    button("panel", t.index, "index"),
    button("panel", t.quests, "quests"),
    button("panel", t.settings, "settings"),
    button("mute", t.mute),
  ].join("");
}

export function paintHud(state: GameState): void {
  const t = config.texts;
  setText("#coins", `${t.coins} ${fmt(state.coins)}`);
  setText("#gems", `${t.gems} ${fmt(state.gems)}`);
  setText("#rep", `${t.rep} ${repLevel(state.sold)}`);
  setText("#ips", `${t.income} ${state.ips.toFixed(1)}`);
  paintQueue(state);
  const hint = document.querySelector("#hint");
  if (hint) {
    hint.textContent = hintText(state);
  }
  const toast = document.querySelector("#toast");
  if (toast instanceof HTMLElement) {
    const show = state.toast !== "" && state.nowMs < state.toastUntil;
    toast.hidden = !show;
    toast.textContent = show ? state.toast : "";
  }
}

function paintQueue(state: GameState): void {
  const queue = document.querySelector("#queue");
  if (!queue) {
    return;
  }
  const next = `${state.selected}|${state.customers.map((row) => `${row.id}:${row.species}:${row.variant}`).join("|")}`;
  if (next === queueSig) {
    return;
  }
  queueSig = next;
  queue.innerHTML = state.customers.map((row) => {
    const coat = row.variant === "" ? config.texts.any : coatName(row.variant);
    const mark = state.selected === row.id ? "*" : "";
    return button("pick", `${mark}${speciesName(row.species)} ${coat}`, String(row.id));
  }).join("");
}

function hintText(state: GameState): string {
  if (state.tutorial === 0) {
    return config.texts.hintBreed;
  }
  if (state.tutorial === 1) {
    return config.texts.hintSell;
  }
  if (state.tutorial === 2) {
    return config.texts.hintUpgrade;
  }
  const customer = state.customers[0];
  if (!customer) {
    return "";
  }
  const coat = customer.variant === "" ? config.texts.any : coatName(customer.variant);
  return `${config.texts.wants} ${speciesName(customer.species)} ${coat}`;
}

function button(act: string, label: string, id = ""): string {
  return `<button type="button" data-act="${act}" data-id="${id}">${label}</button>`;
}

function setText(sel: string, text: string): void {
  const node = document.querySelector(sel);
  if (node) {
    node.textContent = text;
  }
}
