import { CFG, sec, species } from "../core/config";
import { clock } from "../core/format";
import { isMatch } from "../sim/economy";
import type { Ev, State } from "../sim/types";
import type { World } from "../sim/world";
import { Fx } from "./fx";
import { center, fit, inRect, layoutFor, type Layout } from "./layout";
import { drawCustomer, drawBubble } from "./people";
import { drawEgg, drawPet } from "./pets";
import { drawShop } from "./shop";

export interface Sel { cust: number | null; pet: number | null; drag: { pet: number; x: number; y: number } | null }
export type Hit = { kind: "cust" | "pet" | "habEmpty" | "habLocked" | "den" | "egg" | "hatchEmpty" | "door"; id?: number; index?: number };

/** The shop on the canvas: it fits one of two layouts (wide or tall) into the canvas, draws the state every frame, turns events into effects, and tells what is under a pointer. */
export class Scene {
  fx = new Fx();
  L: Layout = layoutFor(true);
  private k = { s: 1, ox: 0, oy: 0 };
  private cw = 960; private ch = 540; private dpr = 1; private time = 0;
  private happy = new Map<number, number>(); private sadAt = new Map<number, number>();
  hint: { x: number; y: number; text: string } | null = null;

  resize(w: number, h: number, dpr: number): void {
    this.cw = w; this.ch = h; this.dpr = dpr; this.L = layoutFor(w >= h); this.k = fit(this.L, w, h);
  }
  /** Canvas pixels to shop units. */
  toShop(px: number, py: number): { x: number; y: number } { return { x: (px - this.k.ox) / this.k.s, y: (py - this.k.oy) / this.k.s }; }
  /** Shop units to canvas pixels (for DOM overlays). */
  toCanvas(x: number, y: number): { x: number; y: number } { return { x: this.k.ox + x * this.k.s, y: this.k.oy + y * this.k.s }; }
  get scale(): number { return this.k.s; }

  pick(px: number, py: number, w: World): Hit | null {
    const { x, y } = this.toShop(px, py), L = this.L, s = w.s;
    for (const c of s.custs) { const p = L.cust[c.pos]!; if (Math.abs(x - p.x) < 60 && y > p.y - L.custH - 70 && y < p.y + 8) return { kind: "cust", id: c.id }; }
    for (let i = 0; i < L.den.length; i++) if (inRect(L.den[i]!, x, y)) return i < w.denCount ? { kind: "den", index: i } : { kind: "habLocked", index: -1 };
    for (const e of s.eggs) if (inRect(L.hatch[e.slot]!, x, y)) return { kind: "egg", id: e.id };
    for (let i = 0; i < L.hatch.length; i++) if (inRect(L.hatch[i]!, x, y)) return i < w.hatchCount ? { kind: "hatchEmpty", index: i } : { kind: "habLocked", index: -1 };
    for (let i = 0; i < L.hab.length; i++) {
      if (!inRect(L.hab[i]!, x, y)) continue;
      if (i >= w.habitatCount) return { kind: "habLocked", index: i };
      const p = s.pets.find((q) => q.slot === i && q.den < 0);
      return p ? { kind: "pet", id: p.id } : { kind: "habEmpty", index: i };
    }
    if (inRect(L.cafe, x, y) || inRect(L.spa, x, y)) return { kind: "door" };
    return null;
  }

  /** Effects and sounds' companions for what happened during the ticks just run. */
  consume(evs: Ev[], s: State): void {
    const L = this.L, f = this.fx, reg = { x: L.counter.x + L.counter.w - 58, y: L.counter.y - 10 };
    for (const e of evs) {
      if (e.k === "sold") { const c = L.cust[e.n ?? 0]!; f.coins(c.x, c.y - 80, reg.x, reg.y, Math.min(12, 3 + Math.floor((e.price ?? 0) / 40))); f.text(c.x, c.y - L.custH - 20, `+${e.price}${e.tip ? " tip" : ""}`, e.v === 2 ? "#B8860B" : "#4A2F1B"); this.happy.set(e.id ?? 0, this.time + 1.2); if (e.v === 2) f.sparkle(c.x, c.y - 80, 14); }
      else if (e.k === "missed") { const c = L.cust[e.n ?? 0]!; f.puff(c.x, c.y - 60, 5); this.sadAt.set(e.id ?? 0, this.time); }
      else if (e.k === "bred") { const d = L.den[e.slot ?? 0]!, c = center(d); f.hearts(c.x, c.y, 6); }
      else if (e.k === "egg") f.puff(center(L.hatch[e.slot ?? 0]!).x, L.hatch[e.slot ?? 0]!.y + 70, 6);
      else if (e.k === "hatched") { const h = L.hatch[e.slot ?? 0]!, c = center(h); f.sparkle(c.x, h.y + 60, 10, e.v === 2 ? "#FFD84A" : "#FFFFFF"); if (e.v === 2 || e.sp === "dragonling") { f.confetti(c.x, h.y + 40, 50); f.glow(c.x, h.y + 50); } else if (e.v === 1) f.confetti(c.x, h.y + 40, 12); }
      else if (e.k === "discover") f.sparkle(L.W / 2, 40, 6, "#B36BFF");
    }
    void s;
  }

  render(ctx: CanvasRenderingContext2D, w: World, sel: Sel, dt: number): void {
    this.time += dt; this.fx.update(dt);
    const s = w.s, L = this.L, { s: k, ox, oy } = this.k, zoom = 1 + 0.05 * this.fx.zoom, t = this.time;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, this.cw, this.ch);
    ctx.fillStyle = "#4A2F1B"; ctx.fillRect(0, 0, this.cw, this.ch);
    ctx.setTransform(this.dpr * k * zoom, 0, 0, this.dpr * k * zoom, this.dpr * (ox - (zoom - 1) * L.W * k / 2), this.dpr * (oy - (zoom - 1) * L.H * k / 2));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, L.W, L.H); ctx.clip();
    drawShop(ctx, L, s, t);
    const cust = sel.cust === null ? undefined : s.custs.find((c) => c.id === sel.cust);
    // pets in habitats (a pet in a den is shown in the den)
    L.hab.forEach((r, i) => {
      if (i >= w.habitatCount) { ctx.fillStyle = "rgba(74,47,27,0.35)"; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.fill(); this.lock(ctx, center(r).x, center(r).y); return; }
      const p = s.pets.find((q) => q.slot === i);
      if (!p) { ctx.strokeStyle = "rgba(74,47,27,0.3)"; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeRect(r.x + 14, r.y + 14, r.w - 28, r.h - 28); ctx.setLineDash([]); return; }
      if (p.den >= 0) { ctx.fillStyle = "rgba(255,126,182,0.25)"; ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); return; }
      const glow = cust && isMatch(cust, p), selected = sel.pet === p.id;
      if (glow || selected) { ctx.fillStyle = selected ? "rgba(255,201,51,0.6)" : "rgba(255,255,160,0.55)"; ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h - 12, r.w * 0.46, 16, 0, 0, 7); ctx.fill(); }
      const drag = sel.drag?.pet === p.id;
      drawPet(ctx, species(p.sp), p.adult, p.v, r.x + r.w / 2, r.y + r.h - 8, Math.min(r.w, r.h) * 1.05, t + i, drag ? 0 : (this.happy.get(p.id) ?? 0) > t ? 1 : 0);
      if (p.cd > 0 && p.adult) { ctx.fillStyle = "rgba(74,47,27,0.6)"; ctx.font = "700 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(clock(p.cd / 10), r.x + r.w / 2, r.y + 12); }
      if (!p.adult) { ctx.fillStyle = "rgba(74,47,27,0.7)"; ctx.font = "700 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(clock(p.t / 10), r.x + r.w / 2, r.y + 12); }
    });
    // dens: the pair, a progress bar, an egg waiting for a free hatchery slot
    L.den.forEach((r, i) => {
      if (i >= w.denCount) { ctx.fillStyle = "rgba(74,47,27,0.4)"; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 16); ctx.fill(); this.lock(ctx, center(r).x, center(r).y); return; }
      const d = s.dens[i]!;
      [d.a, d.b].forEach((id, j) => { const p = s.pets.find((q) => q.id === id); if (p) drawPet(ctx, species(p.sp), true, p.v, r.x + r.w * (j ? 0.72 : 0.28), r.y + r.h - 22, r.w * 0.8, t + j, d.b >= 0 ? 1 : 0); });
      if (d.a >= 0 && d.b >= 0) { ctx.fillStyle = "rgba(74,47,27,0.25)"; ctx.fillRect(r.x + 8, r.y + r.h - 14, r.w - 16, 7); ctx.fillStyle = "#FF7EB6"; ctx.fillRect(r.x + 8, r.y + r.h - 14, (r.w - 16) * (1 - d.t / sec(CFG.game.breedSec)), 7); }
      if (d.out) drawEgg(ctx, species(d.out.sp), d.out.v, r.x + r.w / 2, r.y + r.h - 10, 44, t, 1);
    });
    L.hatch.forEach((r, i) => { if (i >= w.hatchCount) { ctx.fillStyle = "rgba(74,47,27,0.4)"; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 16); ctx.fill(); this.lock(ctx, center(r).x, center(r).y); } });
    for (const e of s.eggs) { const r = L.hatch[e.slot]!, sp = species(e.sp), total = w.eggTicks(e.sp); drawEgg(ctx, sp, e.v, r.x + r.w / 2, r.y + r.h - 22, r.w * 0.95, t, 1 - e.t / total); ctx.fillStyle = "#4A2F1B"; ctx.font = "700 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(e.ready ? "!" : clock(e.t / 10), r.x + r.w / 2, r.y + r.h - 4); }
    // customers in front of the counter
    for (const c of s.custs) {
      const p = L.cust[c.pos]!, mood = (this.happy.get(c.id) ?? 0) > t ? 1 : 0;
      drawCustomer(ctx, c, p.x, p.y, L.custH, t, mood, sel.cust === c.id);
      drawBubble(ctx, c, p.x, p.y - L.custH - 48, t, sel.cust === c.id);
    }
    this.fx.draw(ctx);
    if (sel.drag) { const p = this.toShop(sel.drag.x, sel.drag.y), pet = s.pets.find((q) => q.id === sel.drag!.pet); if (pet) drawPet(ctx, species(pet.sp), pet.adult, pet.v, p.x, p.y + 30, 100, t, 1); }
    if (this.hint) this.drawHint(ctx, this.hint, t);
    ctx.restore();
  }

  private lock(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.fillStyle = "#FFC933"; ctx.strokeStyle = "#4A2F1B"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(x - 11, y - 4, 22, 17, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 5, 7, Math.PI, 0); ctx.stroke();
  }

  /** The tutorial hand: a bouncing arrow with a short label (at most 8 words), kept inside the shop box. */
  private drawHint(ctx: CanvasRenderingContext2D, h: { x: number; y: number; text: string }, t: number): void {
    const bob = Math.sin(t * 6) * 6, x = Math.max(70, Math.min(this.L.W - 70, h.x)), y = Math.max(h.y + bob, 92); // 92 keeps the label (54 above the tip) clear of the top bar
    ctx.fillStyle = "#FFF6E0"; ctx.strokeStyle = "#4A2F1B"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y - 22); ctx.lineTo(x - 5, y - 22); ctx.lineTo(x - 5, y - 44); ctx.lineTo(x + 5, y - 44); ctx.lineTo(x + 5, y - 22); ctx.lineTo(x + 14, y - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = "800 18px system-ui"; ctx.textAlign = "center"; const tw = ctx.measureText(h.text).width + 20; ctx.fillStyle = "rgba(255,246,224,0.95)"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 78, tw, 30, 15); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = "rgba(74,47,27,0.95)"; ctx.fillStyle = "#4A2F1B"; ctx.fillText(h.text, x, y - 56);
  }
}
