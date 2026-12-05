import { CFG, t } from "../core/config";
import { clock, num } from "../core/format";
import type { World } from "../sim/world";
import { btn, el } from "./dom";

export type Panel = "market" | "upgrades" | "decor" | "index" | "quests" | "settings";
export interface HudActions { open(p: Panel): void; breed(): void; mute(): void }

/** The top bar (coins, gems, reputation, income) and the bottom bar (the six panels, Breed, sound). Text is only touched when a value changes. */
export class Hud {
  readonly top = el("div", "hud-top");
  readonly bar = el("div", "hud-bar");
  private coins = el("span", "val"); private gems = el("span", "val"); private rep = el("span", "rep"); private ips = el("span", "ips small");
  private repFill = el("i"); private boosts = el("div", "boosts");
  private buttons = new Map<string, HTMLButtonElement>();
  private cache = new Map<string, string>();
  private muteBtn: HTMLButtonElement;

  constructor(a: HudActions) {
    const pill = (cls: string, val: HTMLElement, title: string): HTMLElement => { const p = el("div", "pill"); p.title = title; p.append(el("span", `ico ${cls}`), val); return p; };
    const repBox = el("div", "pill repbox"); const bar = el("div", "bar"); bar.append(this.repFill); repBox.append(this.rep, bar);
    this.top.append(pill("coin", this.coins, t("coins")), pill("gem", this.gems, t("gems")), repBox, this.ips, this.boosts);
    const defs: Array<[Panel, string, string]> = [["market", "market", "1"], ["upgrades", "upgrades", "2"], ["decor", "decor", "3"], ["index", "index", "4"], ["quests", "quests", "5"]];
    for (const [p, label, key] of defs) { const b = btn(t(label), () => a.open(p), "btn tab"); b.append(el("kbd", "", key)); b.setAttribute("aria-keyshortcuts", key); this.buttons.set(p, b); this.bar.append(b); }
    const breed = btn(t("breed"), () => a.breed(), "btn tab primary"); breed.append(el("kbd", "", "B")); this.buttons.set("breed", breed);
    this.muteBtn = btn(t("sound"), () => a.mute(), "btn tab small"); this.muteBtn.append(el("kbd", "", "M"));
    const set = btn(t("settings"), () => a.open("settings"), "btn tab small"); this.buttons.set("settings", set);
    this.bar.append(breed, this.muteBtn, set);
  }

  private text(key: string, node: HTMLElement, value: string): void { if (this.cache.get(key) !== value) { this.cache.set(key, value); node.textContent = value; } }
  private flag(b: HTMLElement, cls: string, on: boolean): void { b.classList.toggle(cls, on); }
  button(id: string): HTMLButtonElement | undefined { return this.buttons.get(id); }
  setMuted(m: boolean): void { this.muteBtn.setAttribute("aria-pressed", String(m)); this.muteBtn.classList.toggle("on", m); }

  update(w: World, hints: { pulse?: string; badge?: Partial<Record<Panel, number>> }): void {
    const s = w.s, th = CFG.reputation.thresholds, next = th[s.rep], prev = th[s.rep - 1]!;
    this.text("coins", this.coins, num(s.coins)); this.text("gems", this.gems, num(s.gems));
    this.text("rep", this.rep, `${t("rep")} ${s.rep}`);
    this.repFill.style.width = `${next === undefined ? 100 : Math.round((100 * (s.stats.sold - prev)) / (next - prev))}%`;
    this.text("ips", this.ips, `${s.ips >= 10 ? Math.round(s.ips) : s.ips.toFixed(1)}/s`);
    const bs: string[] = [];
    if (s.tick < s.doubleUntil) bs.push(`2x ${clock((s.doubleUntil - s.tick) / 10)}`);
    if (s.tick < s.charmUntil) bs.push(`${t("charm")} ${clock((s.charmUntil - s.tick) / 10)}`);
    this.text("boosts", this.boosts, bs.join("  "));
    for (const [id, b] of this.buttons) {
      this.flag(b, "pulse", hints.pulse === id);
      const n = hints.badge?.[id as Panel] ?? 0, badge = b.querySelector(".badge");
      if (n > 0 && !badge) b.append(el("i", "badge", String(n))); else if (n > 0 && badge) badge.textContent = String(n); else badge?.remove();
    }
  }
}
