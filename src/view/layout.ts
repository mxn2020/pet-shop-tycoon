import { config } from "../sim/config";

export function cagePos(slot: number): { x: number; y: number } {
  const cols = config.layout.cageCols;
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  return {
    x: config.layout.cageX + col * config.layout.cageDx,
    y: config.layout.cageY - row * config.layout.cageDy,
  };
}

export function denPos(index: number): { x: number; y: number } {
  return {
    x: config.layout.denX,
    y: config.layout.denY - index * config.layout.denDy,
  };
}

export function hatchPos(index: number): { x: number; y: number } {
  return {
    x: config.layout.hatchX,
    y: config.layout.hatchY - index * config.layout.hatchDy,
  };
}

export function customerPos(index: number): { x: number; y: number } {
  return {
    x: config.layout.custX - index * config.layout.custDx,
    y: config.layout.custY,
  };
}
