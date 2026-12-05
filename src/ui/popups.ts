import { CFG, SPECIES, species, t, tierOf } from "../core/config";
import { away, clock, num } from "../core/format";
import type { Pet } from "../sim/types";
import { canPair } from "../sim/genetics";
import { btn, el } from "./dom";
import { petIcon, rewardedButton, type UiCtx } from "./icons";
import { panel } from "./modal";

/** Welcome Back: what the shop earned while away. Doubling is by a rewarded ad (only when one is available) or by paying a quarter of the amount in coins. */
export function welcomePanel(c: UiCtx, seconds: number, earned: number, done: () => void): HTMLElement {
  const s = c.world.s, box = el("div", "stack"), pay = Math.floor(earned * CFG.ads.rewarded[1]!.altPct!);
  let doubled = false;
  const dbl = (): void => { if (doubled) return; doubled = true; s.coins += earned; s.stats.earned += earned; c.save(); c.refresh(); };
  const alt = btn(t("doubleFor", { n: num(pay) }), () => { if (s.coins >= pay) { s.coins -= pay; dbl(); } }, "btn small gold");
  alt.disabled = earned <= 0 || s.coins < pay;
  const rw = rewardedButton(c, "rw_offline_double", t("watchAd"), dbl);
  const buttons = el("div", "buttons"); if (rw) buttons.append(rw); if (earned > 0) buttons.append(alt);
  box.append(el("p", "lead", t("awayFor", { t: away(seconds) })), el("p", "lead big", `+${num(earned)} ${t("coins")}`), buttons, btn(t("collect"), done, "btn primary big"));
  return panel(t("welcomeBack"), [box]);
}

/** Reputation level-up: the new pet unlocked and the rewards. */
export function repPanel(level: number, done: () => void): HTMLElement {
  const sp = SPECIES.find((p) => p.unlock === level && !p.mutationOnly), box = el("div", "stack");
  if (sp) box.append(petIcon(sp.id, 0, 96), el("p", "lead", t("unlockedPet", { name: sp.name })));
  box.append(el("p", "lead", `+${CFG.reputation.coinsPerLevel * level} ${t("coins")}, +${CFG.reputation.gems} ${t("gems")}`), btn(t("nice"), done, "btn primary big"));
  return panel(t("repUp", { n: level }), [box]);
}

/** A Golden or Dragonling hatch celebration. */
export function rarePanel(spId: string, v: number, done: () => void): HTMLElement {
  const name = `${v === 2 ? CFG.game.variantNames[2] + " " : ""}${species(spId).name}`;
  return panel(t("rareHatch"), [el("div", "stack center", ""), petIcon(spId, v, 120), el("p", "lead", t("rareText", { name })), btn(t("nice"), done, "btn primary big")]);
}

/** An egg: who is inside the shell, the time left, and the Egg Warmer (gems) to hatch it now. */
export function eggPanel(c: UiCtx, eggId: number): HTMLElement {
  const e = c.world.s.eggs.find((x) => x.id === eggId);
  if (!e) return panel(t("egg"), [el("p", "", t("eggGone"))], () => c.close());
  const sp = species(e.sp), cost = CFG.game.gems.eggWarmer;
  const warm = btn(t("warm", { n: cost }), () => { if (c.cmd({ c: "warm", egg: e.id })) { c.close(); } else c.toast(c.world.s.gems < cost ? t("needGems") : t("shopFull")); }, "btn gold");
  warm.disabled = c.world.s.gems < cost;
  return panel(t("egg"), [petIcon(e.sp, e.v, 96), el("p", "lead", `${e.v > 0 ? CFG.game.variantNames[e.v] + " " : ""}${sp.name}`), el("p", "coins", e.ready ? t("waitingRoom") : t("hatchesIn", { n: clock(e.t / 10) })), warm], () => c.close());
}

/** The pet picker for a breeding den: free adults that fit the first one chosen (same species or one tier apart). */
export function pickerPanel(c: UiCtx, den: number): HTMLElement {
  const w = c.world, d = w.s.dens[den]!, first = d.a >= 0 ? w.petById(d.a) : undefined;
  const list = w.s.pets.filter((p) => p.adult && p.den < 0 && p.cd <= 0 && (!first || canPair(first, p))).sort((a, b) => tierOf(a.sp) - tierOf(b.sp) || a.v - b.v);
  const rows = list.map((p: Pet) => {
    const r = el("div", "item"), tx = el("div", "item-text");
    tx.append(el("strong", "", `${p.v > 0 ? CFG.game.variantNames[p.v] + " " : ""}${species(p.sp).name}`));
    r.append(petIcon(p.sp, p.v, 44), tx, btn(t("choose"), () => { if (c.cmd({ c: "pair", den, pet: p.id })) { c.close(); if (w.s.dens[den]!.a >= 0 && w.s.dens[den]!.b < 0) c.toast(t("pickSecond")); } }, "btn small gold"));
    return r;
  });
  return panel(t("denTitle"), [first ? el("p", "small", t("pickSecondNote")) : el("p", "small", t("pickFirstNote")), ...(rows.length ? rows : [el("p", "lead", t("noPets"))])], () => c.close());
}

/** Confirm before selling the last adult of a species. */
export function confirmPanel(text: string, yes: () => void, no: () => void): HTMLElement {
  return panel(t("sure"), [el("p", "lead", text), btn(t("yes"), yes, "btn primary big"), btn(t("no"), no, "btn big")]);
}
