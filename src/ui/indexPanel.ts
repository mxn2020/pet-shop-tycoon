import { CFG, SPECIES, t, tierOf } from "../core/config";
import { el } from "./dom";
import { petIcon, type UiCtx } from "./icons";
import { panel } from "./modal";

/** The Pet Index: 10 species x 3 variants = 30 entries; silhouettes until found. A first find of a variant pays coins; all three of a species pay gems. */
export function indexPanel(c: UiCtx): HTMLElement {
  const s = c.world.s, found = s.index.length;
  const rows = SPECIES.map((sp) => {
    const row = el("div", "item index"), done = s.indexDone.includes(sp.id), cells = el("div", "cells");
    for (let v = 0; v < 3; v++) {
      const has = s.index.includes(`${sp.id}:${v}`), cell = el("div", `cell${has ? " has" : ""}`);
      cell.append(petIcon(sp.id, v, 54, !has), el("small", "", has ? CFG.game.variantNames[v]! : "?"));
      cell.title = has ? `${CFG.game.variantNames[v]} ${sp.name}` : t("notFound");
      cells.append(cell);
    }
    const text = el("div", "item-text"); text.append(el("strong", "", s.index.some((k) => k.startsWith(sp.id)) ? sp.name : "???"), el("small", "", done ? t("complete") : t("findReward", { n: CFG.game.index.coinsPerSpecies * tierOf(sp.id) })));
    row.append(text, cells); return row;
  });
  return panel(t("index"), [el("p", "coins", t("found", { n: found, max: 30 })), el("p", "small", t("indexNote", { n: CFG.game.index.speciesGems })), ...rows], () => c.close());
}
