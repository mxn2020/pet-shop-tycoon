import * as THREE from "three";
import { config, speciesById } from "../sim/config";
import type { Customer, GameState, Pet } from "../sim/types";
import type { View } from "./boot";
import { customerPos, hatchPos } from "./layout";
import { hex } from "./meshes";

export function paintActors(state: GameState, view: View): void {
  hide(view.pets);
  hide(view.eggs);
  hide(view.customers);
  placePets(state, view);
  placeEggs(state, view);
  placeCustomers(state, view);
}

function hide(list: THREE.Object3D[]): void {
  for (const item of list) {
    item.visible = false;
  }
}

function placePets(state: GameState, view: View): void {
  for (let i = 0; i < state.pets.length && i < view.pets.length; i += 1) {
    const pet = state.pets[i];
    const group = view.pets[i];
    if (!pet || !group) {
      continue;
    }
    const cage = view.cages[pet.slot];
    const x = cage ? cage.position.x : 0;
    const y = cage ? cage.position.y : 0;
    group.visible = true;
    group.position.set(x, y, config.layout.petZ);
    const faceX = 1;
    const faceY = 0;
    group.rotation.z = Math.atan2(faceY, faceX);
    const base = pet.stage === "baby" ? config.layout.babyScale : 1;
    const match = wants(state, pet);
    group.scale.setScalar(match ? base * config.layout.matchScale : base);
    const spec = speciesById(pet.species);
    tintPet(group, hex(spec ? spec.color : config.palette.ink), pet.variant === "spotted", pet.variant === "golden");
    view.hits.push({ kind: "pet", id: pet.id, x, y });
  }
}

function placeEggs(state: GameState, view: View): void {
  for (let i = 0; i < state.eggs.length && i < view.eggs.length; i += 1) {
    const egg = state.eggs[i];
    const mesh = view.eggs[i];
    if (!egg || !mesh) {
      continue;
    }
    const at = hatchPos(i);
    mesh.visible = true;
    mesh.position.set(at.x, at.y, config.layout.petZ);
    const spec = speciesById(egg.species);
    if (mesh.material instanceof THREE.MeshLambertMaterial) {
      const color = egg.variant === "golden" ? config.palette.gold : spec ? spec.color : config.palette.egg;
      mesh.material.color.setHex(hex(color));
    }
    view.hits.push({ kind: "egg", id: egg.id, x: at.x, y: at.y });
  }
}

function placeCustomers(state: GameState, view: View): void {
  for (let i = 0; i < state.customers.length && i < view.customers.length; i += 1) {
    const customer = state.customers[i];
    const group = view.customers[i];
    if (!customer || !group) {
      continue;
    }
    const at = customerPos(i);
    const spot = walk(customer, at.x);
    group.visible = true;
    group.position.set(spot, at.y, config.layout.actorZ);
    const dx = at.x - config.layout.doorX;
    const dy = 0;
    group.rotation.z = Math.atan2(dy, dx);
    group.scale.setScalar(state.selected === customer.id ? config.layout.matchScale : 1);
    tintCustomer(group, customer);
    view.hits.push({ kind: "customer", id: customer.id, x: spot, y: at.y });
  }
}

function walk(customer: Customer, x: number): number {
  const portion = config.customers.walkPortion;
  const arrive = 1 - customer.left / customer.max;
  if (arrive >= portion) {
    return x;
  }
  const t = arrive / portion;
  return config.layout.doorX + (x - config.layout.doorX) * t;
}

function wants(state: GameState, pet: Pet): boolean {
  const customer = state.customers.find((row) => row.id === state.selected);
  if (!customer || pet.stage !== "adult" || pet.den >= 0) {
    return false;
  }
  if (customer.species !== pet.species) {
    return false;
  }
  if (customer.variant !== "" && customer.variant !== pet.variant) {
    return false;
  }
  return true;
}

function tintPet(group: THREE.Group, color: number, spotted: boolean, golden: boolean): void {
  const body = golden ? hex(config.palette.gold) : color;
  for (const child of group.children) {
    if (!(child instanceof THREE.Mesh) || !(child.material instanceof THREE.MeshLambertMaterial)) {
      continue;
    }
    if (child.name === "spot") {
      child.visible = spotted && !golden;
      continue;
    }
    if (child.name === "eye") {
      continue;
    }
    child.material.color.setHex(body);
  }
}

function tintCustomer(group: THREE.Group, customer: Customer): void {
  const spec = speciesById(customer.species);
  for (const child of group.children) {
    if (!(child instanceof THREE.Mesh) || !(child.material instanceof THREE.MeshLambertMaterial)) {
      continue;
    }
    if (child.name === "hat") {
      child.visible = customer.vip;
    }
    if (child.name === "mark" && spec) {
      child.material.color.setHex(hex(spec.color));
    }
    if (child.name === "body") {
      const color = customer.vip ? config.palette.vip : config.palette.customer;
      child.material.color.setHex(hex(color));
    }
  }
}
