import { species } from "../core/config";
import type { AdsService } from "../ads/ads";
import type { Cmd } from "../sim/types";
import type { World } from "../sim/world";
import { drawPet } from "../view/pets";
import { btn } from "./dom";

/** What every panel gets from the game: the world, a way to run a command (with its sound and error toast), and the services. */
export interface UiCtx {
  world: World; ads: AdsService;
  refresh(): void; close(): void; cmd(c: Cmd): boolean; toast(text: string): void; save(): void; play(name: "click" | "error" | "gem" | "decor" | "upgrade" | "quest"): void;
}

/** A small picture of a pet (a canvas, drawn once). `locked` greys it into a silhouette. */
export function petIcon(sp: string, v: number, size = 56, locked = false): HTMLCanvasElement {
  const c = document.createElement("canvas"), d = Math.min(devicePixelRatio || 1, 2);
  c.width = c.height = Math.round(size * d); c.style.width = c.style.height = `${size}px`; c.className = locked ? "icon sil" : "icon";
  const ctx = c.getContext("2d")!; ctx.scale(d, d);
  drawPet(ctx, species(sp), true, v, size / 2, size * 0.98, size * 0.98, 0);
  return c;
}

/**
 * A rewarded-offer button bound to the ads service. It is NOT rendered at all when the offer is unavailable (always the case while ads are off), so no dead buttons exist;
 * the coin or gem alternative button is separate and always rendered.
 */
export function rewardedButton(ctx: UiCtx, placement: string, label: string, onRewarded: () => void): HTMLElement | null {
  if (!ctx.ads.canShowRewarded(placement)) return null;
  const b = btn(label, () => { b.disabled = true; void ctx.ads.showRewarded(placement).then((r) => { if (r === "rewarded") onRewarded(); b.disabled = false; ctx.refresh(); }); }, "btn small blue video");
  return b;
}
