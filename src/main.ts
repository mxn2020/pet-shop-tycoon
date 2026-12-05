import { suspend, unlock } from "./audio/tones";
import { pumpMusic } from "./audio/tones";
import { config } from "./sim/config";
import { loadGame, saveGame } from "./save/storage";
import { step } from "./sim/tick";
import { localPlatform } from "./platform/localPlatform";
import { bindInput } from "./ui/input";
import { mountHud, paintHud } from "./ui/hud";
import { paintPanel } from "./ui/panels";
import { makeView } from "./view/boot";
import { paintWorld, resize } from "./view/scene";

const canvas = document.querySelector("#view");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Missing view");
}

const platform = localPlatform();
const state = loadGame(Date.now());
if (platform.adsEnabled) {
  state.paused = false;
}
const view = makeView(canvas);
mountHud();
bindInput(state, view, () => saveGame(state));

let last = performance.now();
let acc = 0;
let savedAt = 0;

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.nowMs = Date.now();
  if (!document.hidden && !state.paused) {
    acc += dt;
    while (acc >= config.economy.step) {
      step(state, config.economy.step);
      acc -= config.economy.step;
    }
    if (state.nowMs - savedAt > config.economy.autosaveMs) {
      savedAt = state.nowMs;
      saveGame(state);
    }
    pumpMusic(state, now);
  }
  resize(view);
  paintWorld(state, view);
  paintHud(state);
  paintPanel(state);
  requestAnimationFrame(frame);
}

window.addEventListener("resize", () => resize(view));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    saveGame(state);
    suspend();
  } else {
    unlock(state);
  }
});
window.addEventListener("pagehide", () => saveGame(state));
requestAnimationFrame(frame);
