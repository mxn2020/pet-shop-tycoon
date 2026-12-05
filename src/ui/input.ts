import { toneFor, unlock } from "../audio/tones";
import { ads } from "../ads/service";
import {
  buyBoost,
  buyCharm,
  buyDecor,
  buyPet,
  buyUpgrade,
  callVip,
  doubleOffline,
  hatchAll,
  warmEgg,
} from "../sim/actions";
import { breedBest } from "../sim/breed";
import { config } from "../sim/config";
import { claimQuest } from "../sim/quests";
import { sellBest } from "../sim/sales";
import { say } from "../sim/text";
import type { GameState } from "../sim/types";
import { clearGame } from "../save/storage";
import type { View } from "../view/boot";
import { bindPointer } from "./pointer";

export function bindInput(state: GameState, view: View, save: () => void): void {
  document.body.addEventListener("click", (event) => {
    unlock(state);
    onClick(state, event, save);
  });
  document.body.addEventListener("input", (event) => onSlide(state, event, save));
  window.addEventListener("keydown", (event) => onKey(state, event, save));
  bindPointer(state, view, save);
}

function onClick(state: GameState, event: Event, save: () => void): void {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest("[data-act]");
  if (!(button instanceof HTMLElement)) {
    return;
  }
  run(state, button.dataset.act ?? "", button.dataset.id ?? "", save);
}

function onKey(state: GameState, event: KeyboardEvent, save: () => void): void {
  unlock(state);
  if (event.code === "Space") {
    event.preventDefault();
    sellBest(state, false);
  } else if (event.code === "KeyB") {
    breedBest(state);
  } else if (event.code === "KeyM") {
    state.mute = !state.mute;
  } else if (event.code === "Escape") {
    state.panel = "";
    state.repPopup = 0;
    state.rarePopup = "";
  } else if (event.code === "Digit1") {
    state.panel = "market";
  } else if (event.code === "Digit2") {
    state.panel = "upgrades";
  } else if (event.code === "Digit3") {
    state.panel = "decor";
  } else if (event.code === "Digit4") {
    state.panel = "index";
  } else if (event.code === "Digit5") {
    state.panel = "quests";
  } else {
    return;
  }
  toneFor(state, state.toastKey);
  save();
}

function onSlide(state: GameState, event: Event, save: () => void): void {
  if (!(event.target instanceof HTMLInputElement)) {
    return;
  }
  const key = event.target.dataset.slider;
  const value = Number(event.target.value) / 100;
  if (key === "music") {
    state.music = value;
  } else if (key === "sfx") {
    state.sfx = value;
  } else {
    return;
  }
  save();
}

function run(state: GameState, act: string, id: string, save: () => void): void {
  if (act === "reset") {
    armReset(state);
    save();
    return;
  }
  state.resetArm = false;
  if (act === "breed") breedBest(state);
  else if (act === "sell") sellBest(state, false);
  else if (act === "panel") state.panel = state.panel === id ? "" : id;
  else if (act === "close") state.panel = "";
  else if (act === "mute") state.mute = !state.mute;
  else if (act === "buy-pet") buyPet(state, id);
  else if (act === "buy-upgrade") buyUpgrade(state, id);
  else if (act === "buy-decor") buyDecor(state, id);
  else if (act === "claim") claimQuest(state, id);
  else if (act === "pick") state.selected = Number(id);
  else if (act === "warm") warmEgg(state);
  else if (act === "hatch-all") hatchAll(state);
  else if (act === "vip") callVip(state);
  else if (act === "charm") buyCharm(state);
  else if (act === "boost") buyBoost(state);
  else if (act === "welcome-double") doubleOffline(state);
  else if (act === "welcome-close") closeWelcome(state);
  else if (act === "rep-close") closeRep(state);
  else if (act === "rare-close") closeRare(state);
  toneFor(state, state.toastKey);
  save();
}

function armReset(state: GameState): void {
  if (!state.resetArm) {
    state.resetArm = true;
    say(state, "confirm");
    return;
  }
  clearGame();
  location.reload();
}

function closeWelcome(state: GameState): void {
  state.showWelcome = false;
  state.panel = "";
  const breakId = config.ads.breaks[0]?.id ?? "";
  void ads.showMidgame(breakId);
}

function closeRep(state: GameState): void {
  const level = state.repPopup;
  state.repPopup = 0;
  if (level >= config.ads.repMin) {
    const breakId = config.ads.breaks[1]?.id ?? "";
    void ads.showMidgame(breakId);
  }
}

function closeRare(state: GameState): void {
  state.rarePopup = "";
  const breakId = config.ads.breaks[2]?.id ?? "";
  void ads.showMidgame(breakId);
}
