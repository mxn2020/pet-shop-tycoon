import { config } from "../sim/config";
import { fmt } from "../sim/format";
import { unlocked } from "../sim/rules";
import { coatName, questLine, speciesName } from "../sim/text";
import type { GameState, Variant } from "../sim/types";

const coats: Variant[] = ["normal", "spotted", "golden"];

export function indexHtml(state: GameState): string {
  const rows = config.species.list.map((row) => {
    const cells = coats.map((coat) => {
      const known = state.index[`${row.id}:${coat}`] === true;
      if (!known) {
        return config.texts.locked;
      }
      return coatName(coat);
    });
    const open = unlocked(state, row.id) || cells.some((cell) => cell !== config.texts.locked);
    const name = open ? speciesName(row.id) : config.texts.locked;
    return `<p>${name}: ${cells.join(", ")}</p>`;
  });
  return wrap(config.texts.index, rows.join(""));
}

export function questHtml(state: GameState): string {
  const rows = state.quests.map((quest) => {
    const line = `${questLine(quest.id)} ${quest.have}/${quest.need}`;
    if (quest.claimed) {
      return `<p>${line} ${config.texts.claimed}</p>`;
    }
    if (quest.have < quest.need) {
      return `<p>${line}</p>`;
    }
    return `<p>${line}</p>` + button("claim", config.texts.claim, quest.id);
  });
  const streak = `<p>${config.texts.streakLabel} ${config.texts.day} ${state.streak}</p>`;
  return wrap(config.texts.quests, streak + rows.join(""));
}

export function settingsHtml(state: GameState): string {
  const music = Math.round(state.music * 100);
  const sfx = Math.round(state.sfx * 100);
  const reset = state.resetArm ? config.texts.resetSure : config.texts.reset;
  return wrap(
    config.texts.settings,
    [
      `<label>${config.texts.music}<input data-slider="music" type="range" min="0" max="100" value="${music}" /></label>`,
      `<label>${config.texts.sound}<input data-slider="sfx" type="range" min="0" max="100" value="${sfx}" /></label>`,
      button("reset", reset),
      `<p>${config.texts.credits}</p>`,
    ].join(""),
  );
}

export function welcomeHtml(state: GameState): string {
  const body = `<p>${config.texts.offline} ${fmt(state.offlineCoins)}</p>`
    + button("welcome-double", config.texts.doublePay)
    + button("welcome-close", config.texts.collect);
  return wrap(config.texts.welcome, body);
}

export function repHtml(state: GameState): string {
  const body = `<p>${config.texts.repUp} ${state.repPopup}</p>` + button("rep-close", config.texts.close);
  return wrap(config.texts.rep, body);
}

export function rareHtml(state: GameState): string {
  const body = `<p>${config.texts.rare} ${speciesName(state.rarePopup)}</p>` + button("rare-close", config.texts.close);
  return wrap(config.texts.rare, body);
}

function wrap(title: string, body: string): string {
  return `<h2>${title}</h2>${body}`;
}

function button(act: string, label: string, id = ""): string {
  return `<button type="button" data-act="${act}" data-id="${id}">${label}</button>`;
}
