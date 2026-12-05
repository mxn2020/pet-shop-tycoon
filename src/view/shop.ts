import * as THREE from "three";
import { config } from "../sim/config";
import { denCount, habitatSlots, hatchSlots } from "../sim/rules";
import type { GameState } from "../sim/types";
import type { View } from "./boot";
import { cagePos, denPos, hatchPos } from "./layout";
import { hex } from "./meshes";

export function paintShop(state: GameState, view: View): void {
  paint(view.wall, wallColor(state));
  paint(view.floor, floorColor(state));
  paint(view.counter, counterColor(state));
  const light = state.decor.lighting ?? 0;
  view.lamp.visible = light > 0;
  const lampScale = light >= 2 ? 1.5 : 1;
  view.lamp.scale.set(lampScale, lampScale, 1);
  const plants = state.decor.plants ?? 0;
  view.plant.visible = plants > 0;
  view.plant.scale.setScalar(plants >= 2 ? 1.35 : 1);
  const banner = state.decor.banner ?? 0;
  view.banner.visible = banner > 0;
  paint(view.banner, banner >= 2 ? config.palette.neon : config.palette.banner);
  placeCages(state, view);
  placeDens(state, view);
  placeNests(state, view);
  view.hits.push({ kind: "door", id: 0, x: view.cafe.position.x, y: view.cafe.position.y });
  view.hits.push({ kind: "door", id: 1, x: view.spa.position.x, y: view.spa.position.y });
}

function placeCages(state: GameState, view: View): void {
  const open = habitatSlots(state);
  for (let i = 0; i < view.cages.length; i += 1) {
    const mesh = view.cages[i];
    if (!mesh) {
      continue;
    }
    const at = cagePos(i);
    mesh.visible = i < open;
    mesh.position.set(at.x, at.y, 0);
    paint(mesh, config.palette.cage);
    const used = state.pets.some((pet) => pet.slot === i);
    if (mesh.visible && !used) {
      view.hits.push({ kind: "slot", id: i, x: at.x, y: at.y });
    }
  }
}

function placeDens(state: GameState, view: View): void {
  const open = denCount(state);
  for (let i = 0; i < view.dens.length; i += 1) {
    const mesh = view.dens[i];
    const den = state.dens[i];
    if (!mesh) {
      continue;
    }
    const at = denPos(i);
    mesh.visible = i < open;
    mesh.position.set(at.x, at.y, 0.05);
    paint(mesh, den && den.a !== 0 ? config.palette.coral : config.palette.den);
    if (mesh.visible) {
      view.hits.push({ kind: "den", id: i, x: at.x, y: at.y });
    }
  }
}

function placeNests(state: GameState, view: View): void {
  const open = hatchSlots(state);
  for (let i = 0; i < view.nests.length; i += 1) {
    const mesh = view.nests[i];
    if (!mesh) {
      continue;
    }
    const at = hatchPos(i);
    mesh.visible = i < open;
    mesh.position.set(at.x, at.y, 0.05);
    paint(mesh, config.palette.nest);
  }
}

function wallColor(state: GameState): string {
  const tier = state.decor.wallpaper ?? 0;
  if (tier >= 2) return config.palette.stripe;
  if (tier === 1) return config.palette.sky;
  return config.palette.wall;
}

function floorColor(state: GameState): string {
  const tier = state.decor.floor ?? 0;
  if (tier >= 2) return config.palette.carpet;
  if (tier === 1) return config.palette.tile;
  return config.palette.floor;
}

function counterColor(state: GameState): string {
  const tier = state.decor.counter ?? 0;
  if (tier >= 2) return config.palette.counterGold;
  if (tier === 1) return config.palette.candy;
  return config.palette.counter;
}

function paint(mesh: THREE.Mesh, color: string): void {
  if (mesh.material instanceof THREE.MeshLambertMaterial) {
    mesh.material.color.setHex(hex(color));
  }
}
