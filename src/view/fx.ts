import { star } from "./pets";

type Kind = "coin" | "heart" | "spark" | "confetti" | "text" | "puff" | "glow";
interface P { kind: Kind; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; text?: string; tx?: number; ty?: number }
const CONFETTI = ["#FFC933", "#FF8F7A", "#9ADFC4", "#BFE6FF", "#B36BFF", "#FFFFFF"];
const MAX = 400;

/** Particles in shop units, in real time. `low` is the low-end mode of the settings: about a third of the particles. */
export class Fx {
  private list: P[] = [];
  low = false;
  zoom = 0;
  private add(p: P): void { if (this.list.length >= MAX) this.list.shift(); this.list.push(p); }
  clear(): void { this.list.length = 0; this.zoom = 0; }
  private n(k: number): number { return this.low ? Math.max(1, Math.ceil(k / 3)) : k; }

  /** Coins fly from a sale to the register. */
  coins(x: number, y: number, tx: number, ty: number, count: number): void {
    for (let i = 0; i < this.n(count); i++) this.add({ kind: "coin", x, y, vx: (Math.random() - 0.5) * 120, vy: -80 - Math.random() * 80, life: 0.8 + Math.random() * 0.2, max: 1, size: 8, color: "#FFC933", tx, ty });
  }
  hearts(x: number, y: number, count = 4): void {
    for (let i = 0; i < this.n(count); i++) this.add({ kind: "heart", x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 30, life: 1.1, max: 1.1, size: 9, color: "#FF7EB6" });
  }
  sparkle(x: number, y: number, count = 8, color = "#FFE066"): void {
    for (let i = 0; i < this.n(count); i++) this.add({ kind: "spark", x, y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.8) * 120, life: 0.7, max: 0.7, size: 6 + Math.random() * 5, color });
  }
  confetti(x: number, y: number, count = 40): void {
    for (let i = 0; i < this.n(count); i++) this.add({ kind: "confetti", x, y, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 380 - 60, life: 1.6, max: 1.6, size: 5, color: CONFETTI[i % CONFETTI.length]! });
  }
  puff(x: number, y: number, count = 6): void {
    for (let i = 0; i < this.n(count); i++) this.add({ kind: "puff", x, y, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 40, life: 0.5, max: 0.5, size: 10, color: "#FFFFFF" });
  }
  text(x: number, y: number, text: string, color = "#4A2F1B"): void { this.add({ kind: "text", x, y, vx: 0, vy: -36, life: 1.1, max: 1.1, size: 22, color, text }); }
  glow(x: number, y: number): void { this.add({ kind: "glow", x, y, vx: 0, vy: 0, life: 0.9, max: 0.9, size: 90, color: "#FFE066" }); this.zoom = 1; }

  update(dt: number): void {
    this.zoom = Math.max(0, this.zoom - dt * 1.2);
    for (const p of this.list) {
      p.life -= dt;
      if (p.kind === "coin" && p.tx !== undefined && p.ty !== undefined) { const k = 1 - Math.max(0, p.life) / p.max; if (k > 0.35) { p.vx += (p.tx - p.x) * 9 * dt; p.vy += (p.ty - p.y) * 9 * dt; p.vx *= 0.9; p.vy *= 0.9; } else p.vy += 300 * dt; }
      if (p.kind === "confetti") p.vy += 700 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.list) {
      const a = Math.max(0, Math.min(1, p.life / p.max * 1.5));
      ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.strokeStyle = "#4A2F1B";
      if (p.kind === "coin") { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
      else if (p.kind === "heart") { ctx.font = `${p.size * 2}px system-ui`; ctx.textAlign = "center"; ctx.fillText("♥", p.x, p.y); }
      else if (p.kind === "spark") star(ctx, p.x, p.y, p.size);
      else if (p.kind === "confetti") ctx.fillRect(p.x - p.size, p.y - p.size / 2, p.size * 2, p.size);
      else if (p.kind === "puff") { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (2 - a), 0, 7); ctx.fill(); }
      else if (p.kind === "glow") { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (2 - a)); g.addColorStop(0, "rgba(255,240,150,0.9)"); g.addColorStop(1, "rgba(255,240,150,0)"); ctx.fillStyle = g; ctx.fillRect(p.x - 200, p.y - 200, 400, 400); }
      else if (p.kind === "text") { ctx.font = `800 ${p.size}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#FFFFFF"; ctx.strokeText(p.text!, p.x, p.y); ctx.fillText(p.text!, p.x, p.y); }
    }
    ctx.globalAlpha = 1;
  }
}
