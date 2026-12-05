import { CFG, SPOTS, t } from "../core/config";
import { num } from "../core/format";
import { mood } from "../sim/economy";
import { btn, el } from "./dom";
import type { UiCtx } from "./icons";
import { panel } from "./modal";

/** Six spots, three looks each (free, middle, top). The next look is bought in order; it needs a reputation level. Mood bonus raises prices (middle +3%, top +6%, at most +36%). */
export function decorPanel(c: UiCtx): HTMLElement {
  const s = c.world.s;
  const rows = SPOTS.map((sp) => {
    const cur = s.decor[sp.id] ?? 0, next = sp.looks[cur + 1], row = el("div", "item"), text = el("div", "item-text"), sw = el("div", "looks");
    sp.looks.forEach((l, i) => { const d = el("span", `look${i <= cur ? " own" : ""}${i === cur ? " cur" : ""}`); d.style.background = l.c.length === 9 ? "#fff" : l.c; d.title = l.name; sw.append(d); });
    text.append(el("strong", "", `${sp.name}: ${sp.looks[cur]!.name}`), sw);
    row.append(text);
    if (next) {
      const locked = s.rep < next.minRep, b = btn(locked ? t("needRep", { n: next.minRep }) : `${next.name} ${num(next.cost)}`, () => { if (c.cmd({ c: "decor", spot: sp.id, look: cur + 1 })) { c.play("decor"); c.refresh(); } }, "btn small gold");
      b.disabled = locked || s.coins < next.cost; b.setAttribute("aria-label", t("buyDecorAria", { name: next.name, n: next.cost })); row.append(b);
    } else row.append(el("span", "tag", t("maxed")));
    return row;
  });
  const total = Math.round(mood(s) * 100);
  return panel(t("decor"), [el("p", "coins", t("moodNow", { n: total, max: Math.round(CFG.decor.moodTop * SPOTS.length * 100) })), ...rows], () => c.close());
}
