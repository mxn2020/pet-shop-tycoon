import type { Actions } from "./actions";
import type { Scene, Sel } from "./view/scene";
import type { World } from "./sim/world";

const DRAG = 12;

/** Pointer (mouse and touch through one code path, a 12 px drag threshold) and the keyboard. */
export class Input {
  private down: { x: number; y: number; pet: number | null; dragging: boolean; id: number } | null = null;
  constructor(private canvas: HTMLCanvasElement, private scene: Scene, private world: () => World, private sel: Sel, private act: Actions, private can: () => boolean, private first: () => void, private mute: () => void) {
    canvas.addEventListener("pointerdown", (e) => this.onDown(e));
    canvas.addEventListener("pointermove", (e) => this.onMove(e));
    canvas.addEventListener("pointerup", (e) => this.onUp(e));
    canvas.addEventListener("pointercancel", () => { this.down = null; this.sel.drag = null; });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    addEventListener("keydown", (e) => this.onKey(e));
  }
  private pos(e: PointerEvent): { x: number; y: number } { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  private onDown(e: PointerEvent): void {
    this.first();
    if (!this.can()) return;
    const p = this.pos(e), h = this.scene.pick(p.x, p.y, this.world());
    this.down = { x: p.x, y: p.y, pet: h?.kind === "pet" && this.world().petById(h.id!)?.adult ? h.id! : null, dragging: false, id: e.pointerId };
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* not supported: the drag still works inside the canvas */ }
  }
  private onMove(e: PointerEvent): void {
    const d = this.down;
    if (!d || d.id !== e.pointerId || d.pet === null) return;
    const p = this.pos(e);
    if (!d.dragging && Math.hypot(p.x - d.x, p.y - d.y) > DRAG) d.dragging = true;
    if (d.dragging) this.sel.drag = { pet: d.pet, x: p.x, y: p.y };
  }
  private onUp(e: PointerEvent): void {
    const d = this.down; this.down = null;
    if (!d || d.id !== e.pointerId || !this.can()) { this.sel.drag = null; return; }
    const p = this.pos(e), h = this.scene.pick(p.x, p.y, this.world());
    if (d.dragging && d.pet !== null) this.act.drop(d.pet, h); else this.act.tap(h);
    this.sel.drag = null;
  }

  private onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") { this.act.close(); return; }
    if (k === "m" || k === "M") { this.mute(); return; }
    if (!this.can()) return;
    const panels = ["market", "upgrades", "decor", "index", "quests"] as const;
    if (/^[1-5]$/.test(k)) { this.act.open(panels[Number(k) - 1]!); return; }
    if (k === " ") { e.preventDefault(); this.act.spaceSell(); } else if (k === "b" || k === "B") this.act.breedBest();
  }
}
