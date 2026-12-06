import { SPOTS, t } from "../core/config";
import type { State } from "../sim/types";
import { center, type Layout, type Rect } from "./layout";

const INK = "#4A2F1B";
const look = (s: State, id: string): { c: string; n: number } => { const sp = SPOTS.find((p) => p.id === id)!, n = s.decor[id] ?? 0; return { c: sp.looks[n]!.c, n }; };

function rr(ctx: CanvasRenderingContext2D, r: Rect, radius: number, fill: string, stroke = INK, lw = 3): void {
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, radius); ctx.fillStyle = fill; ctx.fill(); if (lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

/** The shop room: wallpaper, floor, lighting, plants, banner, the counter with its register, and the habitat, den and hatchery furniture. Decor looks come from the state. */
export function drawShop(ctx: CanvasRenderingContext2D, L: Layout, s: State, time: number): void {
  const wall = look(s, "wallpaper"), floor = look(s, "floor"), light = look(s, "lighting"), plants = look(s, "plants"), counter = look(s, "counter"), banner = look(s, "banner");
  const floorY = L.wide ? 445 : 735;
  ctx.fillStyle = wall.c; ctx.fillRect(0, 0, L.W, floorY);
  if (wall.n === 2) { ctx.fillStyle = "rgba(255,255,255,0.45)"; for (let x = 0; x < L.W; x += 48) ctx.fillRect(x, 0, 22, floorY); }
  if (wall.n === 1) { ctx.fillStyle = "rgba(255,255,255,0.3)"; for (let x = 24; x < L.W; x += 96) for (let y = 24; y < floorY; y += 96) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); } }
  ctx.fillStyle = floor.c; ctx.fillRect(0, floorY, L.W, L.H - floorY);
  ctx.fillStyle = "rgba(74,47,27,0.14)"; for (let x = 0; x < L.W; x += floor.n === 1 ? 60 : 90) ctx.fillRect(x, floorY, 3, L.H - floorY);
  if (floor.n === 1) for (let y = floorY + 30; y < L.H; y += 30) ctx.fillRect(0, y, L.W, 2);
  ctx.fillStyle = INK; ctx.fillRect(0, floorY - 4, L.W, 6);
  // lighting: a hanging lamp whose shape follows the look
  const lx = L.wide ? 330 : 270;
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, light.n === 2 ? 22 : 16); ctx.stroke();
  const glow = ctx.createRadialGradient(lx, 30, 4, lx, 30, 150 + light.n * 40); glow.addColorStop(0, "rgba(255,240,170,0.5)"); glow.addColorStop(1, "rgba(255,240,170,0)"); ctx.fillStyle = glow; ctx.fillRect(lx - 220, 0, 440, 240);
  ctx.fillStyle = light.c; ctx.beginPath(); if (light.n === 0) ctx.arc(lx, 30, 11, 0, 7); else if (light.n === 1) ctx.roundRect(lx - 12, 18, 24, 30, 6); else { ctx.moveTo(lx - 40, 24); ctx.lineTo(lx + 40, 24); ctx.lineTo(lx + 22, 54); ctx.lineTo(lx - 22, 54); ctx.closePath(); }
  ctx.fill(); ctx.stroke();
  if (light.n === 2) for (let i = -2; i <= 2; i++) { ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(lx + i * 16, 62 + Math.abs(i) * -2, 4, 0, 7); ctx.fill(); }
  // banner: bunting flags or a neon sign
  if (banner.n === 1) { for (let i = 0; i < 14; i++) { const x = (L.W / 14) * i + 14; ctx.fillStyle = ["#FF8F7A", "#FFD54A", "#9ADFC4", "#BFE6FF"][i % 4]!; ctx.beginPath(); ctx.moveTo(x - 14, 0); ctx.lineTo(x + 14, 0); ctx.lineTo(x, 26); ctx.closePath(); ctx.fill(); } }
  if (banner.n === 2) { const bx = L.wide ? 540 : 150, flick = 0.8 + 0.2 * Math.sin(time * 7); ctx.shadowColor = "#B36BFF"; ctx.shadowBlur = 16 * flick; ctx.strokeStyle = "#E3C4FF"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(bx, 10, 120, 34, 17); ctx.stroke(); ctx.font = "800 20px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#F3E0FF"; ctx.fillText("PETS", bx + 60, 34); ctx.shadowBlur = 0; }
  // plants in the corner
  if (plants.n > 0) { const px = L.wide ? 680 : 520, py = floorY; for (let i = 0; i < 3 + plants.n * 3; i++) { ctx.fillStyle = plants.c; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px - 22 + i * 7 - plants.n * 6, py - 20 - (i % 3) * 14, 7, 28 + (i % 4) * 8, (i - 3) * 0.25, 0, 7); ctx.fill(); ctx.stroke(); } ctx.fillStyle = "#C25B3A"; ctx.fillRect(px - 20, py - 12, 40, 14); }
  // habitat, den and hatchery furniture
  for (const h of L.hab) rr(ctx, h, 14, "rgba(255,255,255,0.35)", INK, 2.5);
  for (const d of L.den) { rr(ctx, d, 16, "#FFC0CB"); ctx.fillStyle = "#FF7EB6"; ctx.font = "700 18px system-ui"; ctx.textAlign = "center"; ctx.fillText("♥", d.x + d.w / 2, d.y + 20); }
  for (const h of L.hatch) { rr(ctx, h, 16, "#FFE9B0"); const c = center(h); const g = ctx.createRadialGradient(c.x, h.y, 2, c.x, h.y, 70); g.addColorStop(0, "rgba(255,200,90,0.5)"); g.addColorStop(1, "rgba(255,200,90,0)"); ctx.fillStyle = g; ctx.fillRect(h.x - 10, h.y, h.w + 20, h.h); }
  // counter and register
  const c = L.counter; rr(ctx, c, 12, counter.c); ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.fillRect(c.x + 8, c.y + 6, c.w - 16, 10);
  if (counter.n === 1) for (let x = c.x + 20; x < c.x + c.w - 20; x += 40) { ctx.fillStyle = "#FFFFFF"; ctx.fillRect(x, c.y + 24, 18, 6); }
  if (counter.n === 2) for (let x = c.x + 30; x < c.x + c.w - 30; x += 60) { ctx.fillStyle = "#FFF6B0"; ctx.beginPath(); ctx.arc(x, c.y + 36, 6, 0, 7); ctx.fill(); }
  const rx = c.x + c.w - 90, ry = c.y - 22; ctx.fillStyle = "#9AA3B5"; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(rx, ry, 64, 28, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#6FD17A"; ctx.fillRect(rx + 8, ry - 12, 36, 14); ctx.strokeRect(rx + 8, ry - 12, 36, 14);
  // the locked Cafe and Spa doors
  for (const [d, name] of [[L.cafe, t("cafe")], [L.spa, t("spa")]] as const) {
    rr(ctx, d, 10, "#B58A5A"); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(d.x + 6, d.y + 6, d.w - 12, d.h * 0.4);
    const c0 = center(d), mid = { x: c0.x, y: L.wide ? c0.y : c0.y - 11 }; ctx.fillStyle = "#FFC933"; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(mid.x - 9, mid.y - 2, 18, 15, 3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(mid.x, mid.y - 3, 6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = `800 ${L.wide ? 13 : 10}px system-ui`; ctx.textAlign = "center"; ctx.fillText(name, c0.x, L.wide ? d.y + d.h - 22 : d.y + d.h - 6); if (L.wide) { ctx.font = "600 11px system-ui"; ctx.fillText(t("comingSoon"), c0.x, d.y + d.h - 8); }
  }
}
