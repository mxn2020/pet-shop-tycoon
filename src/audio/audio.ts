import { CFG } from "../core/config";
import { Music } from "./music";

export type Sfx = "click" | "bell" | "request" | "kaching1" | "kaching2" | "kaching3" | "coins" | "wobble" | "crack" | "hatch" | "squeak" | "hearts" | "upgrade" | "decor" | "golden" | "error" | "quest" | "rep" | "welcome" | "gem";

interface Voice { stop(): void; end: number }

/**
 * All sound is made in code with WebAudio (no files, no requests). It starts only after the first gesture, stops while paused or the tab is hidden (the context is suspended),
 * never has more than 16 voices at once (the oldest is cut), and never plays the same sound twice within a few milliseconds.
 */
export class AudioService {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private sfxBus!: GainNode;
  private voices: Voice[] = [];
  private last = new Map<Sfx, number>();
  private vol = { master: CFG.audio.master, music: CFG.audio.music, sfx: CFG.audio.sfx, muted: false };
  private held = false;
  readonly music = new Music();

  unlock(): void {
    if (this.ctx) { if (this.ctx.state === "suspended" && !this.held) void this.ctx.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.master = this.ctx.createGain(); this.sfxBus = this.ctx.createGain();
    const comp = this.ctx.createDynamicsCompressor();
    this.sfxBus.connect(comp); comp.connect(this.master); this.master.connect(this.ctx.destination);
    this.music.attach(this.ctx, this.master);
    this.apply();
    if (this.held) void this.ctx.suspend();
  }
  get unlocked(): boolean { return this.ctx !== null; }
  setVolumes(v: { master: number; music: number; sfx: number; muted: boolean }): void { this.vol = { ...v }; this.apply(); }
  private apply(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.muted ? 0 : this.vol.master;
    this.sfxBus.gain.value = this.vol.sfx;
    this.music.setVolume(this.vol.music);
  }
  /** An ad, the menu or a hidden tab holds the audio. */
  hold(on: boolean): void {
    this.held = on;
    if (!this.ctx) return;
    if (on) void this.ctx.suspend(); else void this.ctx.resume();
  }

  private voice(dur: number, build: (c: AudioContext, out: AudioNode, t: number) => Array<{ stop(t?: number): void }>): void {
    const c = this.ctx;
    if (!c || this.held || this.vol.muted) return;
    const now = c.currentTime;
    this.voices = this.voices.filter((v) => v.end > now);
    if (this.voices.length >= CFG.audio.voices) this.voices.shift()?.stop();
    const g = c.createGain(); g.connect(this.sfxBus);
    const nodes = build(c, g, now);
    this.voices.push({ end: now + dur, stop: () => { g.disconnect(); nodes.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } }); } });
  }

  private tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.3, to = 0, delay = 0): void {
    this.voice(dur + delay, (c, out, t0) => {
      const t = t0 + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
      return [o];
    });
  }
  private notes(freqs: number[], dur: number, type: OscillatorType, gain: number, gap = 0.09): void { freqs.forEach((f, i) => this.tone(f, dur, type, gain, 0, i * gap)); }

  play(name: Sfx): void {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - (this.last.get(name) ?? -1e9) < CFG.audio.minGapMs) return;
    this.last.set(name, now);
    const r = Math.random();
    switch (name) {
      case "click": this.tone(640, 0.05, "square", 0.07); break;
      case "bell": this.notes([1319, 988], 0.3, "sine", 0.18, 0.12); break;
      case "request": this.tone(520, 0.08, "triangle", 0.15, 780); break;
      case "kaching1": this.notes([988, 1319], 0.12, "square", 0.1, 0.07); break;
      case "kaching2": this.notes([784, 1047, 1319], 0.14, "square", 0.11, 0.07); break;
      case "kaching3": this.notes([784, 988, 1175, 1568], 0.16, "square", 0.12, 0.07); break;
      case "coins": this.notes([1319, 1568, 1760], 0.05, "triangle", 0.08, 0.04); break;
      case "wobble": this.tone(300, 0.12, "triangle", 0.15, 380); this.tone(380, 0.12, "triangle", 0.15, 300, 0.14); break;
      case "crack": this.tone(900, 0.04, "square", 0.12, 400); this.tone(700, 0.05, "square", 0.1, 300, 0.07); break;
      case "hatch": this.notes([523, 659, 784], 0.12, "triangle", 0.2, 0.08); break;
      case "squeak": this.tone(900 + r * 500, 0.1, "sine", 0.15, 1400 + r * 400); break;
      case "hearts": this.notes([659, 784], 0.15, "sine", 0.15, 0.1); break;
      case "upgrade": this.notes([440, 554, 659, 880], 0.12, "triangle", 0.18, 0.07); break;
      case "decor": this.notes([392, 523], 0.15, "triangle", 0.18, 0.1); break;
      case "golden": this.notes([523, 659, 784, 1047, 1319, 1568], 0.3, "triangle", 0.2, 0.11); break;
      case "error": this.tone(220, 0.12, "triangle", 0.15, 160); break;
      case "quest": this.notes([784, 988, 1175], 0.15, "triangle", 0.18, 0.09); break;
      case "rep": this.notes([523, 659, 784, 1047], 0.2, "triangle", 0.2, 0.12); break;
      case "welcome": this.notes([659, 784, 988, 1319], 0.18, "sine", 0.18, 0.1); break;
      case "gem": this.notes([1568, 2093], 0.1, "sine", 0.12, 0.06); break;
    }
  }
}
