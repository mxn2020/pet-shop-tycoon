import { config } from "../sim/config";
import type { GameState } from "../sim/types";

let ctx: AudioContext | null = null;
let nextMusic = 0;

export function unlock(state: GameState): void {
  if (state.mute) {
    return;
  }
  if (!ctx) {
    ctx = new AudioContext();
  }
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
}

export function suspend(): void {
  if (ctx && ctx.state === "running") {
    void ctx.suspend();
  }
}

export function blip(state: GameState, freq: number): void {
  if (!ctx || state.mute || state.sfx <= 0) {
    return;
  }
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.value = config.audio.gain * state.sfx;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + config.audio.blip);
}

export function toneFor(state: GameState, kind: string): void {
  if (kind === "sold") {
    blip(state, pitch(state));
    return;
  }
  if (kind === "bred") {
    blip(state, config.audio.breed);
    return;
  }
  if (kind === "hatched" || kind === "rare") {
    blip(state, config.audio.hatch);
    return;
  }
  if (kind === "bought" || kind === "quest") {
    blip(state, config.audio.buy);
    return;
  }
  if (kind === "poor" || kind === "need" || kind === "locked") {
    blip(state, config.audio.error);
  }
}

function pitch(state: GameState): number {
  const tiers = config.audio.sellTiers;
  const notes = config.audio.sell;
  if (state.coins < (tiers[0] ?? 80)) {
    return notes[0] ?? 520;
  }
  if (state.coins < (tiers[1] ?? 250)) {
    return notes[1] ?? 660;
  }
  return notes[2] ?? 880;
}

export function pumpMusic(state: GameState, now: number): void {
  if (!ctx || state.mute || state.paused || state.music <= 0) {
    return;
  }
  if (now < nextMusic) {
    return;
  }
  nextMusic = now + config.audio.musicEvery;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = config.audio.music;
  gain.gain.value = config.audio.musicGain * state.music;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.12);
}
