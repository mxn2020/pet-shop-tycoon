export interface Rect { x: number; y: number; w: number; h: number }
export interface Layout {
  W: number; H: number; wide: boolean;
  hab: Rect[]; den: Rect[]; hatch: Rect[]; cust: Array<{ x: number; y: number }>; counter: Rect; cafe: Rect; spa: Rect; custH: number;
}

const r = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });

/** Where everything sits in the shop's own units. A wide screen gets 960 x 540 (habitats left, den and hatchery right, customers at the counter); a tall (phone) screen gets 540 x 820 with the same things stacked. */
export function layoutFor(wide: boolean): Layout {
  if (wide) {
    return {
      W: 960, H: 540, wide, custH: 150,
      hab: Array.from({ length: 12 }, (_, i) => r(36 + (i % 6) * 104, 66 + Math.floor(i / 6) * 110, 96, 100)),
      den: [0, 1, 2].map((i) => r(692 + i * 82, 62, 76, 112)),
      hatch: [0, 1, 2].map((i) => r(692 + i * 82, 190, 76, 92)),
      cust: [0, 1, 2].map((i) => ({ x: 120 + i * 170, y: 458 })),
      counter: r(16, 458, 640, 68), cafe: r(700, 330, 100, 190), spa: r(820, 330, 100, 190),
    };
  }
  return {
    W: 540, H: 820, wide, custH: 140,
    hab: Array.from({ length: 12 }, (_, i) => r(24 + (i % 3) * 170, 52 + Math.floor(i / 3) * 108, 160, 100)),
    den: [0, 1, 2].map((i) => r(24 + i * 100, 490, 92, 110)),
    hatch: [0, 1, 2].map((i) => r(336 + i * 66, 490, 62, 110)),
    cust: [0, 1, 2].map((i) => ({ x: 90 + i * 180, y: 748 })),
    counter: r(12, 752, 516, 58), cafe: r(24, 6, 70, 40), spa: r(446, 6, 70, 40),
  };
}

export const inRect = (p: Rect, x: number, y: number): boolean => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h;
export const center = (p: Rect): { x: number; y: number } => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 });

/** Fit the shop box into the canvas: one uniform scale, centred. */
export function fit(l: Layout, w: number, h: number): { s: number; ox: number; oy: number } {
  const s = Math.min(w / l.W, h / l.H);
  return { s, ox: (w - l.W * s) / 2, oy: (h - l.H * s) / 2 };
}
