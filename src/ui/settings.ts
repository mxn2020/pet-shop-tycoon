import { t } from "../core/config";
import type { SaveService } from "../save/save";
import { btn, el, slider, toggle } from "./dom";
import { panel } from "./modal";

/** Settings: music and sound sliders, mute (saved), fewer effects, reset progress (two confirms) and the credits (text only, no links). */
export function settingsPanel(save: SaveService, apply: () => void, close: () => void, onReset: () => void): HTMLElement {
  const s = save.data.settings;
  const vol = (k: "master" | "music" | "sfx", v: number): void => { s[k] = v; apply(); save.save(); };
  const reset = el("div", "row"); let stage = 0;
  const b = btn(t("reset"), () => {
    stage += 1;
    if (stage === 1) { b.textContent = t("resetAsk"); b.classList.add("danger"); } else if (stage === 2) b.textContent = t("resetAsk2");
    else { onReset(); stage = 0; b.textContent = t("reset"); b.classList.remove("danger"); }
  }, "btn small");
  reset.append(b);
  return panel(t("settings"), [
    slider(t("master"), s.master, (v) => vol("master", v)), slider(t("music"), s.music, (v) => vol("music", v)), slider(t("sound"), s.sfx, (v) => vol("sfx", v)),
    toggle(t("muted"), s.muted, t("on"), t("off"), (v) => { s.muted = v; apply(); save.save(); }),
    toggle(t("lowFx"), s.lowFx, t("on"), t("off"), (v) => { s.lowFx = v; apply(); save.save(); }),
    reset, el("h3", "", t("credits")), el("p", "small", t("creditsText")),
  ], close);
}
