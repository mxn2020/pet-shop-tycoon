import { CFG } from "../core/config";

/** A looping "sneaky spooky" garden tune, played by a small look-ahead scheduler: a plucked minor-pentatonic line over a soft bass, two moods (battle and map). Made in code, no files. */
export class Music {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private timer = 0;
  private step = 0;
  private nextT = 0;
  private mode: "off" | "battle" | "map" = "off";

  attach(ctx: AudioContext, out: AudioNode): void { this.ctx = ctx; this.gain = ctx.createGain(); this.gain.connect(out); }
  setVolume(v: number): void { if (this.gain) this.gain.gain.value = v; }

  play(mode: "battle" | "map"): void {
    if (!this.ctx || this.mode === mode) return;
    this.mode = mode; this.step = 0; this.nextT = this.ctx.currentTime + 0.1;
    if (!this.timer) this.timer = window.setInterval(() => this.pump(), 100);
  }
  stop(): void { this.mode = "off"; if (this.timer) { clearInterval(this.timer); this.timer = 0; } }

  private note(freq: number, t: number, dur: number, type: OscillatorType, gain: number): void {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.gain!); o.start(t); o.stop(t + dur + 0.05);
  }

  private pump(): void {
    const c = this.ctx;
    if (!c || !this.gain || this.mode === "off") return;
    const beat = 60 / CFG.audio.bpm / 2, sc = CFG.audio.scale, root = CFG.audio.rootHz;
    while (this.nextT < c.currentTime + 0.4) {
      const s = this.step, bar = Math.floor(s / 8) % 4, f = (i: number): number => root * 2 ** (sc[((i % sc.length) + sc.length) % sc.length]! / 12) * (i >= sc.length ? 2 : 1);
      if (this.mode === "battle") {
        if (s % 8 === 0) this.note(f(bar === 3 ? 4 : bar === 2 ? 2 : 0) / 2, this.nextT, beat * 4, "triangle", 0.22);
        const pat = [0, -1, 2, -1, 3, 2, -1, 1][s % 8]!;
        if (pat >= 0) this.note(f(pat + (bar % 2 ? 1 : 0) + sc.length), this.nextT, beat * 0.9, "square", 0.05);
      } else {
        if (s % 4 === 0) this.note(f((bar * 2) % sc.length), this.nextT, beat * 3.5, "sine", 0.18);
        if (s % 2 === 0) this.note(f(((s / 2) * 3 + bar) % sc.length) * 2, this.nextT, beat * 1.4, "triangle", 0.04);
      }
      this.nextT += beat; this.step += 1;
    }
  }
}
