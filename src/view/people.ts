import { species } from "../core/config";
import type { Cust } from "../sim/types";
import { drawPet, star } from "./pets";

const INK = "#4A2F1B";
const SKIN = ["#F6D2B0", "#E9B88D", "#C98F63", "#8D5A3B", "#F2C9A0", "#B27A52"];
const OUTFIT = ["#FF8F7A", "#9ADFC4", "#BFE6FF", "#FFD54A", "#B36BFF", "#7CC4FF", "#F7A8C8", "#8FD16A", "#FFB35C", "#6FA8DC", "#E06666", "#A2C4C9"];
/** Eight body shapes: width and height scale, and how round the shoulders are. */
const BODIES = [[1, 1], [1.2, 0.95], [0.85, 1.1], [1.1, 1.05], [0.95, 0.9], [1.25, 1], [0.9, 1.15], [1.05, 0.95]] as const;

/** A friendly customer standing at the counter (feet at (x, y)): a rounded body in an outfit, a round head with simple eyes. `mood`: 0 waiting, 1 happy, -1 sad. */
export function drawCustomer(ctx: CanvasRenderingContext2D, c: Cust, x: number, y: number, h: number, t: number, mood: number, selected: boolean): void {
  const body = Math.floor(c.look / 100) % 8, outfit = c.look % 12, [bw, bh] = BODIES[body]!, skin = SKIN[(body + outfit) % SKIN.length]!;
  const w = h * 0.42 * bw, bodyH = h * 0.55 * bh, sway = Math.sin(t * 1.6 + c.id) * 2, hop = mood > 0 ? Math.abs(Math.sin(t * 12)) * 8 : 0;
  ctx.save(); ctx.translate(x + sway, y - hop);
  if (selected) { ctx.fillStyle = "rgba(255,213,74,0.45)"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.9, 12, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = "rgba(74,47,27,0.18)"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.7, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = c.vip ? "#FFC933" : OUTFIT[outfit]!; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -bodyH, w, bodyH, w * 0.35); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(-w * 0.18, -bodyH * 0.9, w * 0.36, bodyH * 0.2); // collar / scarf stripe
  const hr = h * 0.17, hy = -bodyH - hr * 0.7;
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, hy, hr, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * hr * 0.4, hy - hr * 0.05, hr * 0.1, 0, 7); ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); if (mood < 0) ctx.arc(0, hy + hr * 0.65, hr * 0.3, Math.PI + 0.3, -0.3); else ctx.arc(0, hy + hr * 0.25, hr * (mood > 0 ? 0.35 : 0.22), 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = shadeHair(body); ctx.beginPath(); ctx.arc(0, hy - hr * 0.2, hr * 1.02, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
  if (c.vip) { ctx.fillStyle = "#FFC933"; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-hr * 0.8, hy - hr * 0.8); ctx.lineTo(-hr * 0.6, hy - hr * 1.6); ctx.lineTo(0, hy - hr * 1.1); ctx.lineTo(hr * 0.6, hy - hr * 1.6); ctx.lineTo(hr * 0.8, hy - hr * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
const shadeHair = (b: number): string => ["#4A2F1B", "#8D5A3B", "#222222", "#E6B84A", "#B5522A", "#555555", "#6B3FA0", "#2E4A7A"][b % 8]!;

/** The request bubble above a customer: the species face, a star when a variant is wanted, and a thin ring that runs out with the patience. */
export function drawBubble(ctx: CanvasRenderingContext2D, c: Cust, x: number, y: number, t: number, glow: boolean): void {
  const r = 30, pop = 1 + Math.sin(t * 4 + c.id) * 0.02, k = c.t / c.max;
  ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, r - 3); ctx.lineTo(0, r + 11); ctx.lineTo(8, r - 3); ctx.fillStyle = "#FFFFFF"; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, 7); ctx.clip();
  drawPet(ctx, species(c.sp), true, c.v === 1 ? 1 : 0, 0, r - 4, 56, t, 0);
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = k > 0.5 ? "#6FD17A" : k > 0.25 ? "#FFC933" : "#FF5A5A";
  ctx.beginPath(); ctx.arc(0, 0, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
  if (c.v > 0) { ctx.fillStyle = c.v === 2 ? "#FFC933" : "#FF8F7A"; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; star(ctx, r * 0.7, -r * 0.7, 11); ctx.stroke(); }
  if (glow) { ctx.strokeStyle = "rgba(255,213,74,0.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, 7); ctx.stroke(); }
  ctx.restore();
}
