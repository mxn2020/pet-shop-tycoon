import { CFG, SPECIES, sec, t } from "../core/config";
import { num } from "../core/format";
import { unlocked } from "../sim/economy";
import { btn, el } from "./dom";
import { petIcon, type UiCtx } from "./icons";
import { panel } from "./modal";

/** The Pet Market: any unlocked species as an adult for 2x its base price (a catch-up tool; breeding is cheaper). One purchase per species per 10 seconds. */
export function marketPanel(c: UiCtx): HTMLElement {
  const s = c.world.s, open = unlocked(s), rows = SPECIES.map((sp) => {
    const isOpen = open.includes(sp.id) && !sp.mutationOnly, cost = sp.price * CFG.game.market.mult;
    const wait = Math.max(0, sec(CFG.game.market.cooldownSec) - (s.tick - (s.market[sp.id] ?? -1e9)));
    const row = el("div", `item${isOpen ? "" : " locked"}`), text = el("div", "item-text");
    text.append(el("strong", "", isOpen || open.includes(sp.id) ? sp.name : "???"), el("small", "", sp.mutationOnly ? t("mutationOnly") : isOpen ? t("sellsFor", { n: num(sp.price) }) : t("unlockRep", { n: sp.unlock })));
    row.append(petIcon(sp.id, 0, 48, !isOpen), text);
    if (isOpen) {
      const b = btn(`${num(cost)}`, () => { if (c.cmd({ c: "buyPet", sp: sp.id })) c.refresh(); else c.toast(s.coins < cost ? t("needCoins") : wait > 0 ? t("marketWait") : t("shopFull")); }, "btn small gold");
      b.setAttribute("aria-label", t("buyAria", { name: sp.name, n: cost })); b.disabled = s.coins < cost || wait > 0 || c.world.freeHabitat() < 0;
      row.append(b);
    }
    return row;
  });
  return panel(t("market"), [el("p", "small", t("marketNote")), ...rows], () => c.close());
}
