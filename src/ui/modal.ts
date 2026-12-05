import { btn, el } from "./dom";
import { t } from "../core/config";

/** One modal layer over the game. Panels are plain element trees; opening a new one replaces the old. Esc closes the topmost panel that has a Close button. */
export class Modal {
  readonly root = el("div", "modal");
  private stack: Array<() => HTMLElement> = [];
  private onCloseAll: (() => void) | null = null;

  constructor() {
    this.root.hidden = true;
    this.root.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  get open(): boolean { return !this.root.hidden; }
  get depth(): number { return this.stack.length; }

  /** Show a panel built by `make` (rebuilt when the panel asks to refresh, e.g. after a purchase). `closeAll` runs when the stack is emptied. */
  show(make: () => HTMLElement, closeAll?: () => void, replace = false): void {
    if (replace) this.stack = [];
    if (closeAll) this.onCloseAll = closeAll;
    this.stack.push(make);
    this.render();
  }

  refresh(): void { this.render(); }

  /** Close the top panel; when none is left the layer hides. */
  back(): void {
    this.stack.pop();
    if (this.stack.length === 0) { this.root.hidden = true; this.root.replaceChildren(); const f = this.onCloseAll; this.onCloseAll = null; f?.(); } else this.render();
  }

  closeAll(): void {
    this.stack = [];
    this.root.hidden = true; this.root.replaceChildren();
    const f = this.onCloseAll; this.onCloseAll = null; f?.();
  }

  private render(): void {
    const top = this.stack[this.stack.length - 1];
    if (!top) return;
    this.root.hidden = false;
    const panel = top();
    this.root.replaceChildren(panel);
    (panel.querySelector("[data-focus]") as HTMLElement | null)?.focus();
  }
}

/** A titled panel with an optional Close button. */
export function panel(title: string, body: Node[], onClose?: () => void): HTMLElement {
  const p = el("div", "panel");
  p.append(el("h2", "", title), ...body);
  if (onClose) { const b = btn(t("close"), onClose, "btn ghost"); p.append(b); }
  return p;
}
