import { config } from "../sim/config";
import type { GameState } from "../sim/types";
import { paintActors } from "./actors";
import type { View } from "./boot";
import { paintShop } from "./shop";
import type { Hit } from "./types";

export function resize(view: View): void {
  const canvas = view.renderer.domElement;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width < 1 || height < 1) {
    return;
  }
  view.renderer.setSize(width, height, false);
  const worldW = config.layout.halfW * 2;
  const worldH = config.layout.halfH * 2;
  const aspect = width / height;
  let halfW = worldW / 2;
  let halfH = halfW / aspect;
  if (halfH < worldH / 2) {
    halfH = worldH / 2;
    halfW = halfH * aspect;
  }
  view.camera.left = -halfW;
  view.camera.right = halfW;
  view.camera.top = halfH;
  view.camera.bottom = -halfH;
  view.camera.updateProjectionMatrix();
}

export function paintWorld(state: GameState, view: View): void {
  view.hits = [];
  paintShop(state, view);
  paintActors(state, view);
  view.camera.lookAt(view.camera.position.x, view.camera.position.y, 0);
  view.renderer.render(view.scene, view.camera);
}

export function hitAt(view: View, x: number, y: number): Hit | null {
  let best: Hit | null = null;
  let bestD = config.economy.hit;
  for (const hit of view.hits) {
    const dist = Math.hypot(hit.x - x, hit.y - y);
    if (dist < bestD) {
      bestD = dist;
      best = hit;
    }
  }
  return best;
}

export function pointerWorld(view: View, clientX: number, clientY: number): { x: number; y: number } {
  const canvas = view.renderer.domElement;
  const rect = canvas.getBoundingClientRect();
  const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
  const cam = view.camera;
  const x = cam.position.x + (nx * (cam.right - cam.left)) / 2;
  const y = cam.position.y + (ny * (cam.top - cam.bottom)) / 2;
  return { x, y };
}
