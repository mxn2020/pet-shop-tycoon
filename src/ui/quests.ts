import { CFG, QUESTS, t } from "../core/config";
import { num } from "../core/format";
import { claimQuest, goalOf, questDone } from "../meta/quests";
import { claimStreak, streakDay, streakReady } from "../meta/streak";
import { btn, el } from "./dom";
import type { UiCtx } from "./icons";
import { panel } from "./modal";

/** Today's three quests (new at local midnight) with claim buttons, and the 7-day login streak calendar. */
export function questsPanel(c: UiCtx, day: string): HTMLElement {
  const w = c.world, q = w.s.q;
  const items = q.ids.map((id) => {
    const d = QUESTS.find((x) => x.id === id)!, goal = goalOf(w, d), p = Math.min(goal, q.progress[id] ?? 0), got = q.claimed.includes(id);
    const r = el("div", "item"), text = el("div", "item-text"), bar = el("div", "bar"), fill = el("i");
    fill.style.width = `${Math.round((100 * p) / goal)}%`; bar.append(fill);
    const label = d.kind === "earn" ? t("questEarn", { n: num(goal) }) : d.text;
    text.append(el("strong", "", label), el("small", "", `${num(p)} / ${num(goal)}  ·  +${num(q.reward)} ${t("coins")}, +${d.gems} ${t("gems")}`), bar);
    const b = btn(got ? t("claimed") : t("claim"), () => { if (claimQuest(w, id)) { c.play("quest"); c.save(); c.refresh(); } }, "btn small gold");
    b.disabled = got || !questDone(w, id); r.append(text, b); return r;
  });
  const cur = streakDay(w), cal = el("div", "streak");
  CFG.streak.days.forEach((d, i) => {
    const n = i + 1, cell = el("div", `day${n < cur || (n === cur && !streakReady(w, day)) ? " done" : ""}${n === cur ? " now" : ""}`);
    cell.append(el("strong", "", String(n)), el("small", "", (d as { pet?: string }).pet ? t("freePet") : `${d.gems} ${t("gems")}`));
    cal.append(cell);
  });
  const ready = streakReady(w, day);
  const claim = btn(ready ? t("claimDay", { n: cur }) : t("claimed"), () => { const r = claimStreak(w, day); if (r) { c.play("quest"); c.toast(t("streakGot", { coins: num(r.coins), gems: r.gems })); c.save(); c.refresh(); } }, "btn small gold");
  claim.disabled = !ready;
  return panel(t("quests"), [...items, el("h3", "", t("streak", { n: w.s.streak.count })), cal, claim], () => c.close());
}

/** How many quests or streak rewards wait to be claimed (the badge on the Quests button). */
export function claimable(w: import("../sim/world").World, day: string): number {
  return w.s.q.ids.filter((id) => questDone(w, id) && !w.s.q.claimed.includes(id)).length + (streakReady(w, day) ? 1 : 0);
}
