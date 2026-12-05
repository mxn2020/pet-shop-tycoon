import { t } from "./core/config";
import { isMatch } from "./sim/economy";
import type { World } from "./sim/world";
import type { Panel } from "./ui/hud";
import { center } from "./view/layout";
import type { Scene, Sel } from "./view/scene";

/**
 * The first 30 seconds: breed, tap the customer, tap the matching pet, then the Upgrades button glows. Hints are at most 8 words and only show until the player has done each thing.
 * Returns the hint to draw on the shop and which bottom-bar button should pulse.
 */
export function tutorial(w: World, sel: Sel, scene: Scene, opened: Set<string>): { hint: { x: number; y: number; text: string } | null; pulse?: Panel | "breed"; done: boolean } {
  const s = w.s, L = scene.L;
  if (s.stats.sold >= 3 || opened.has("upgrades")) return { hint: null, done: true };
  if (s.stats.bred === 0 && s.eggs.length === 0 && !s.dens[0]!.out) { const c = center(L.den[0]!); return { hint: { x: c.x, y: L.den[0]!.y - 4, text: t("tutBreed") }, pulse: "breed", done: false }; }
  const first = [...s.custs].sort((a, b) => a.pos - b.pos)[0];
  if (s.stats.sold === 0 && first) {
    if (sel.cust === null && sel.pet === null) { const p = L.cust[first.pos]!; return { hint: { x: p.x, y: p.y - L.custH - 90, text: t("tutCustomer") }, done: false }; }
    const pet = s.pets.find((q) => isMatch(first, q) && q.den < 0);
    if (pet) { const r = L.hab[pet.slot]!; return { hint: { x: r.x + r.w / 2, y: r.y + 6, text: t("tutPet") }, done: false }; }
  }
  if (s.stats.sold >= 1) return { hint: null, pulse: "upgrades", done: false };
  return { hint: null, done: false };
}
