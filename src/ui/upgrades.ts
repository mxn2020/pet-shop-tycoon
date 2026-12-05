import { CFG, UPGRADES, t, upgrade } from "../core/config";
import { num } from "../core/format";
import { upgradeCost } from "../sim/economy";
import { btn, el } from "./dom";
import { rewardedButton, type UiCtx } from "./icons";
import { panel } from "./modal";

const A = CFG.ads.rewarded;
const place = (id: string): (typeof A)[number] => A.find((x) => x.id === id)!;

/** The seven upgrade lines, then the boosts (2x sales, instant hatch, VIP call, Rare Egg Charm): each boost has a coin or gem way in; the watch-an-ad button only exists when an ad is available. */
export function upgradesPanel(c: UiCtx): HTMLElement {
  const s = c.world.s;
  const rows = UPGRADES.map((u) => {
    const lv = s.up[u.id] ?? 0, max = lv >= u.levels, cost = max ? 0 : upgradeCost(u.id, lv);
    const row = el("div", "item"), text = el("div", "item-text"), bar = el("div", "bar"), fill = el("i");
    fill.style.width = `${Math.round((100 * lv) / u.levels)}%`; bar.append(fill);
    text.append(el("strong", "", `${u.name}  ${lv}/${u.levels}`), el("small", "", effect(u.id, lv)), bar);
    row.append(text);
    const b = btn(max ? t("maxed") : num(cost), () => { if (c.cmd({ c: "upgrade", id: u.id })) c.refresh(); }, "btn small gold");
    b.disabled = max || s.coins < cost; b.setAttribute("aria-label", t("buyUpgradeAria", { name: u.name, n: cost })); row.append(b);
    return row;
  });
  return panel(t("upgrades"), [...rows, el("h3", "", t("boosts")), ...boosts(c)], () => c.close());
}

/** What the current level gives, and what the next gives. */
function effect(id: string, lv: number): string {
  const u = upgrade(id), next = lv + 1;
  switch (id) {
    case "habitat": return t("fxHabitat", { n: CFG.upgrades.habitatBase + lv });
    case "den": return t("fxDen", { n: 1 + lv });
    case "hatchery": return t("fxHatchery", { n: 1 + lv });
    case "counter": return t("fxCounter", { a: CFG.customers.intervals[lv]!, b: CFG.customers.intervals[Math.min(next, u.levels)]! });
    case "assistant": return lv === 0 ? t("fxAssistant0", { n: u.every![0]! }) : t("fxAssistant", { n: u.every![lv - 1]! });
    case "quick": return t("fxQuick", { n: Math.round((u.pct ?? 0) * 100 * lv) });
    default: return t("fxMarketing", { n: Math.round((u.pct ?? 0) * 100 * lv) });
  }
}

function boosts(c: UiCtx): HTMLElement[] {
  const w = c.world, s = w.s, ips = Math.max(s.ips, CFG.game.ips.minIps), out: HTMLElement[] = [];
  const row = (title: string, note: string, buttons: Array<HTMLElement | null>): HTMLElement => {
    const r = el("div", "item"), tx = el("div", "item-text"); tx.append(el("strong", "", title), el("small", "", note));
    const bs = el("div", "buttons"); bs.append(...(buttons.filter(Boolean) as HTMLElement[])); r.append(tx, bs); return r;
  };
  const gated = (id: string): boolean => s.stats.sold >= ((place(id) as { minSold?: number }).minSold ?? 0);
  if (gated("rw_double_sales")) {
    const cost = Math.round(ips * place("rw_double_sales").altMinutes! * 60), on = s.tick < s.doubleUntil;
    const alt = btn(t("payCoins", { n: num(cost) }), () => { if (s.coins >= cost) { s.coins -= cost; w.apply({ c: "doubleSales" }); c.play("upgrade"); c.refresh(); } }, "btn small gold"); alt.disabled = on || s.coins < cost;
    out.push(row(t("doubleSales"), t("doubleSalesNote"), [rewardedButton(c, "rw_double_sales", t("watchAd"), () => { w.apply({ c: "doubleSales" }); }), alt]));
  }
  const hatch = btn(t("payGems", { n: CFG.game.gems.instantAll }), () => { if (s.gems >= CFG.game.gems.instantAll) { s.gems -= CFG.game.gems.instantAll; w.apply({ c: "instantAll" }); c.play("upgrade"); c.refresh(); } }, "btn small gold"); hatch.disabled = s.gems < CFG.game.gems.instantAll;
  out.push(row(t("instantHatch"), t("instantHatchNote"), [rewardedButton(c, "rw_instant_hatch", t("watchAd"), () => { w.apply({ c: "instantAll" }); }), hatch]));
  if (gated("rw_vip_customer")) {
    const vip = btn(t("payGems", { n: CFG.game.gems.vip }), () => { if (!c.cmd({ c: "vip" })) c.toast(t("queueFull")); c.refresh(); }, "btn small gold"); vip.disabled = s.gems < CFG.game.gems.vip;
    out.push(row(t("vipCall"), t("vipNote"), [rewardedButton(c, "rw_vip_customer", t("watchAd"), () => { w.apply({ c: "vipFree" }); }), vip]));
  }
  const charm = btn(t("payGems", { n: CFG.game.gems.charm }), () => { c.cmd({ c: "charm" }); c.refresh(); }, "btn small gold"); charm.disabled = s.gems < CFG.game.gems.charm;
  out.push(row(t("charm"), t("charmNote"), [charm]));
  return out;
}
