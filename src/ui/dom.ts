/** Small DOM helpers: all text goes through textContent (nothing is ever parsed as HTML). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function btn(label: string, onClick: () => void, cls = "btn"): HTMLButtonElement {
  const b = el("button", cls, label);
  b.type = "button";
  // pointerdown stops here so a tap on a button can never also drop a block.
  b.addEventListener("pointerdown", (e) => e.stopPropagation());
  b.addEventListener("click", (e) => { e.stopPropagation(); onClick(); });
  return b;
}

export function clear(node: Element): void { node.replaceChildren(); }

/** A labelled slider (0..1) and its value. */
export function slider(label: string, value: number, onChange: (v: number) => void): HTMLElement {
  const row = el("label", "row");
  const input = el("input");
  input.type = "range"; input.min = "0"; input.max = "100"; input.value = String(Math.round(value * 100));
  input.addEventListener("input", () => onChange(Number(input.value) / 100));
  input.addEventListener("pointerdown", (e) => e.stopPropagation());
  row.append(el("span", "", label), input);
  return row;
}

/** A labelled on / off switch. */
export function toggle(label: string, on: boolean, onText: string, offText: string, onChange: (v: boolean) => void): HTMLElement {
  const row = el("div", "row");
  let value = on;
  const b = btn(value ? onText : offText, () => { value = !value; b.textContent = value ? onText : offText; b.setAttribute("aria-pressed", String(value)); onChange(value); }, "btn small");
  b.setAttribute("aria-pressed", String(value));
  row.append(el("span", "", label), b);
  return row;
}
