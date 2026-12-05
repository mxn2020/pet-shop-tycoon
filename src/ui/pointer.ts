import { toneFor, unlock } from "../audio/tones";
import { breedBest } from "../sim/actions";
import { config } from "../sim/config";
import { sell } from "../sim/sales";
import { say } from "../sim/text";
import type { GameState } from "../sim/types";
import type { View } from "../view/boot";
import { hitAt, pointerWorld } from "../view/scene";

export function bindPointer(state: GameState, view: View, save: () => void): void {
  const canvas = view.renderer.domElement;
  let dragId = 0;
  let startX = 0;
  let startY = 0;
  canvas.addEventListener("pointerdown", (event) => {
    unlock(state);
    const world = pointerWorld(view, event.clientX, event.clientY);
    const hit = hitAt(view, world.x, world.y);
    dragId = hit && hit.kind === "pet" ? hit.id : 0;
    startX = event.clientX;
    startY = event.clientY;
    if (!hit || hit.kind === "pet") {
      return;
    }
    if (hit.kind === "customer") {
      state.selected = hit.id;
      state.confirm = 0;
    } else if (hit.kind === "den") {
      breedBest(state);
    } else if (hit.kind === "slot") {
      state.panel = "market";
    } else if (hit.kind === "door") {
      say(state, "coming");
    }
    toneFor(state, state.toastKey);
    save();
  });
  canvas.addEventListener("pointerup", (event) => {
    if (dragId === 0) {
      return;
    }
    const moved = Math.hypot(event.clientX - startX, event.clientY - startY);
    const world = pointerWorld(view, event.clientX, event.clientY);
    const hit = hitAt(view, world.x, world.y);
    const petId = dragId;
    dragId = 0;
    if (moved >= config.economy.dragPx && hit && hit.kind === "customer") {
      sell(state, hit.id, petId, false);
    } else if (moved < config.economy.dragPx && state.selected !== 0) {
      sell(state, state.selected, petId, false);
    }
    toneFor(state, state.toastKey);
    save();
  });
}
