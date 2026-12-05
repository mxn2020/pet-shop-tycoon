import type { Species } from "../core/config";

const INK = "#4A2F1B";

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, stroke = true, rot = 0): void {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke(); }
}
function tri(ctx: CanvasRenderingContext2D, pts: number[], fill: string): void {
  ctx.beginPath(); ctx.moveTo(pts[0]!, pts[1]!); ctx.lineTo(pts[2]!, pts[3]!); ctx.lineTo(pts[4]!, pts[5]!); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
}

/** An egg: the species colour with spots; it wobbles harder as the hatch gets close (`soon` 0..1). */
export function drawEgg(ctx: CanvasRenderingContext2D, sp: Species, v: number, x: number, y: number, size: number, t: number, soon: number): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * (6 + soon * 10)) * 0.05 * (0.3 + soon * 2));
  const w = size * 0.32, h = size * 0.42;
  ell(ctx, 0, -h, w, h, v === 2 ? "#FFE066" : shade(sp.body, 1.05));
  for (const [dx, dy, r] of [[-0.4, -0.9, 0.18], [0.35, -0.6, 0.14], [0, -1.4, 0.12]] as const) ell(ctx, dx * w * 1.6, dy * h, r * w * 1.6, r * w * 1.6, v === 2 ? "#FFF6C0" : shade(sp.body, 0.8), false);
  if (soon > 0.85) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w * 0.6, -h * 1.1); ctx.lineTo(-w * 0.1, -h * 0.9); ctx.lineTo(w * 0.2, -h * 1.15); ctx.lineTo(w * 0.6, -h * 0.9); ctx.stroke(); }
  ctx.restore();
}

/** One pet, standing with its feet at (x, y). stage: "baby" is smaller with bigger eyes; v: 0 normal, 1 spotted, 2 golden. `t` is the animation clock (breathing and blinking). */
export function drawPet(ctx: CanvasRenderingContext2D, sp: Species, adult: boolean, v: number, x: number, y: number, size: number, t: number, happy = 0): void {
  const k = adult ? 1 : 0.62, S = size * k, br = Math.sin(t * 2.4 + x) * S * 0.015, bounce = happy > 0 ? Math.abs(Math.sin(t * 14)) * S * 0.12 : 0;
  const body = v === 2 ? "#FFD84A" : sp.body, belly = v === 2 ? "#FFF2A8" : sp.belly, dark = shade(body, 0.72);
  ctx.save(); ctx.translate(x, y - bounce);
  ell(ctx, 0, 0, S * 0.34, S * 0.06, "rgba(74,47,27,0.18)", false); // shadow
  const bw = S * 0.36, bh = S * 0.3 + br;
  // back and side parts that sit behind the body
  switch (sp.kind) {
    case "shell": ell(ctx, 0, -bh * 1.15, bw * 1.05, bh * 0.95, shade("#7DBF6B", v === 2 ? 1.25 : 0.9)); break;
    case "spiky": for (let i = -3; i <= 3; i++) tri(ctx, [i * bw * 0.28 - 6, -bh * 1.3, i * bw * 0.28, -bh * 2.15 - Math.abs(i) * -3, i * bw * 0.28 + 6, -bh * 1.3], shade(body, 0.6)); break;
    case "wings": tri(ctx, [-bw * 0.6, -bh * 1.5, -bw * 1.9, -bh * 2.5, -bw * 0.9, -bh * 0.8], shade(body, 0.85)); tri(ctx, [bw * 0.6, -bh * 1.5, bw * 1.9, -bh * 2.5, bw * 0.9, -bh * 0.8], shade(body, 0.85)); break;
    case "fox": ell(ctx, bw * 1.15, -bh * 0.9, bw * 0.55, bh * 0.4, body, true, -0.5); ell(ctx, bw * 1.45, -bh * 1.15, bw * 0.2, bh * 0.16, "#FFFFFF", false, -0.5); break;
    case "cat": ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bw * 0.7, -bh * 0.5); ctx.quadraticCurveTo(bw * 1.7, -bh * 0.9, bw * 1.3, -bh * 1.9); ctx.stroke(); ctx.strokeStyle = body; ctx.lineWidth = 3.4; ctx.stroke(); break;
    default: break;
  }
  ell(ctx, 0, -bh, bw, bh, body); // body
  ell(ctx, 0, -bh * 0.8, bw * 0.62, bh * 0.62, belly, false);
  if (v === 1) for (const [dx, dy] of [[-0.55, -1.3], [0.5, -1.1], [-0.1, -1.55], [0.62, -0.55], [-0.62, -0.6]] as const) ell(ctx, dx * bw, dy * bh, bw * 0.13, bw * 0.13, dark, false);
  // head
  const hy = -bh * 1.85 + br, hr = bw * 0.9;
  switch (sp.kind) {
    case "long": ell(ctx, -hr * 0.45, hy - hr * 1.3, hr * 0.22, hr * 0.85, body, true, -0.1); ell(ctx, hr * 0.45, hy - hr * 1.3, hr * 0.22, hr * 0.85, body, true, 0.1); ell(ctx, -hr * 0.45, hy - hr * 1.3, hr * 0.1, hr * 0.55, "#FFB8C8", false); ell(ctx, hr * 0.45, hy - hr * 1.3, hr * 0.1, hr * 0.55, "#FFB8C8", false); break;
    case "cat": case "fox": tri(ctx, [-hr * 0.85, hy - hr * 0.2, -hr * 0.6, hy - hr * 1.35, -hr * 0.1, hy - hr * 0.8], body); tri(ctx, [hr * 0.85, hy - hr * 0.2, hr * 0.6, hy - hr * 1.35, hr * 0.1, hy - hr * 0.8], body); break;
    case "floppy": ell(ctx, -hr * 0.95, hy + hr * 0.1, hr * 0.28, hr * 0.55, dark, true, 0.2); ell(ctx, hr * 0.95, hy + hr * 0.1, hr * 0.28, hr * 0.55, dark, true, -0.2); break;
    case "gills": for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ell(ctx, s * hr * (1.0 + i * 0.1), hy - hr * 0.35 + i * hr * 0.3, hr * 0.38, hr * 0.12, "#FF7EB6", true, s * (0.4 - i * 0.4)); break;
    case "round": ell(ctx, -hr * 0.7, hy - hr * 0.75, hr * 0.26, hr * 0.26, body); ell(ctx, hr * 0.7, hy - hr * 0.75, hr * 0.26, hr * 0.26, body); break;
    case "wings": tri(ctx, [-hr * 0.6, hy - hr * 0.5, -hr * 0.85, hy - hr * 1.5, -hr * 0.2, hy - hr * 0.8], "#FFE066"); tri(ctx, [hr * 0.6, hy - hr * 0.5, hr * 0.85, hy - hr * 1.5, hr * 0.2, hy - hr * 0.8], "#FFE066"); break;
    case "beak": tri(ctx, [-hr * 0.15, hy - hr * 0.9, 0, hy - hr * 1.5, hr * 0.3, hy - hr * 0.85], "#FF8F7A"); break;
    default: break;
  }
  ell(ctx, 0, hy, hr, hr * 0.88, body);
  if (sp.kind === "spiky" || sp.kind === "shell" || sp.kind === "fox") ell(ctx, 0, hy + hr * 0.3, hr * 0.6, hr * 0.4, belly, false);
  const blink = Math.sin(t * 0.9 + x * 0.3) > 0.985 ? 0.15 : 1, er = hr * (adult ? 0.2 : 0.27);
  for (const s of [-1, 1]) { ell(ctx, s * hr * 0.38, hy, er, er * blink, "#FFFFFF"); if (blink > 0.5) { ell(ctx, s * hr * 0.38 + er * 0.12, hy + er * 0.1, er * 0.6, er * 0.6, INK, false); ell(ctx, s * hr * 0.38 + er * 0.35, hy - er * 0.3, er * 0.22, er * 0.22, "#FFFFFF", false); } ell(ctx, s * hr * 0.62, hy + hr * 0.38, hr * 0.14, hr * 0.09, "rgba(255,120,140,0.55)", false); }
  if (sp.kind === "beak") tri(ctx, [-hr * 0.16, hy + hr * 0.15, hr * 0.16, hy + hr * 0.15, 0, hy + hr * 0.5], "#FFA53A"); else { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, hy + hr * 0.3, hr * (happy > 0 ? 0.22 : 0.14), 0.2, Math.PI - 0.2); ctx.stroke(); }
  if (sp.kind === "wings" && adult) { ell(ctx, hr * 1.25, hy + hr * 0.3, hr * 0.14, hr * 0.14, "#FF9F43", false); ell(ctx, hr * 1.4, hy + hr * 0.1, hr * 0.09, hr * 0.12, "#FFD54A", false); }
  if (v === 2) for (let i = 0; i < 4; i++) { const a = t * 2 + i * 1.6, sx = Math.cos(a) * S * 0.45, sy = -S * 0.5 + Math.sin(a * 1.3) * S * 0.45; ctx.fillStyle = "#FFFFFF"; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + i); star(ctx, sx, sy, S * 0.07); ctx.globalAlpha = 1; }
  ctx.restore();
}

/** A four-point sparkle. */
export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
}
