import { createAds } from "./ads/ads";
import { Actions } from "./actions";
import { AudioService, type Sfx } from "./audio/audio";
import { TICK, species, t, validateConfig } from "./core/config";
import { PauseSwitch } from "./core/events";
import { exposeDebug } from "./debug";
import { Input } from "./input";
import { countQuests, ensureQuests } from "./meta/quests";
import { returnFromAway } from "./meta/offline";
import { today } from "./meta/day";
import { touchStreak } from "./meta/streak";
import { createPlatform } from "./platform/platform";
import { SaveService } from "./save/save";
import { World } from "./sim/world";
import type { Ev } from "./sim/types";
import { tutorial } from "./tutorial";
import { el } from "./ui/dom";
import { Hud } from "./ui/hud";
import { Modal } from "./ui/modal";
import { claimable } from "./ui/quests";
import { rarePanel, repPanel, welcomePanel } from "./ui/popups";
import { Scene, type Sel } from "./view/scene";

const STEP = 1 / TICK;

/** The page: layout, the animation-frame loop (a fixed 10 Hz logic step with leftover time carried), event sounds and effects, popups in a queue, ads breaks at natural breaks, saves. Rules are in src/sim. */
export class Game {
  private save = new SaveService();
  private world: World;
  private audio = new AudioService();
  private ads = createAds();
  private platform = createPlatform();
  private pause = new PauseSwitch();
  private modal = new Modal();
  private scene = new Scene();
  private hud: Hud;
  private act: Actions;
  private sel: Sel = { cust: null, pet: null, drag: null };
  private canvas = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d")!;
  private board = el("div", "board");
  private toasts = el("div", "toasts");
  private acc = 0; private last = performance.now(); private lastSave = 0; private dirty = false; private lastDay = ""; private nextCheck = 0;
  private queue: Array<{ show: () => void; breakId?: string }> = [];
  private tut: ReturnType<typeof tutorial> = { hint: null, done: false };

  constructor(root: HTMLElement) {
    validateConfig();
    const d = this.save.data, now = Date.now();
    this.world = new World(d.state);
    this.hud = new Hud({ open: (p) => this.act.open(p), breed: () => this.act.breedBest(), mute: () => this.toggleMute() });
    this.act = new Actions({ world: this.world, save: this.save, audio: this.audio, ads: this.ads, modal: this.modal, hud: this.hud, sel: this.sel, toast: (s) => this.toast(s), applySettings: () => this.applySettings(), resetAll: () => this.resetAll() });
    this.board.append(this.canvas, this.toasts);
    const shop = el("div", "shop"); shop.append(this.hud.top, this.board, this.hud.bar);
    root.append(shop, this.modal.root);
    new Input(this.canvas, this.scene, () => this.world, this.sel, this.act, () => this.canInput(), () => this.audio.unlock(), () => this.toggleMute());
    this.pause.onChange((p) => this.audio.hold(p));
    this.ads.events.on("ad:start", () => this.pause.hold("ad")); this.ads.events.on("ad:end", () => this.pause.release("ad"));
    addEventListener("resize", () => this.resize());
    document.addEventListener("visibilitychange", () => this.visibility());
    addEventListener("pagehide", () => this.persist());
    document.addEventListener("pointerdown", () => { this.audio.unlock(); this.audio.music.play("map"); });
    new ResizeObserver(() => this.resize()).observe(this.board);
    this.applySettings(); this.resize(); void this.platform.init();
    const away = this.save.fresh ? null : returnFromAway(this.world, d.savedAtMs, now);
    this.newDay(now);
    if (away && away.seconds >= 60) this.enqueue(() => this.modal.show(() => welcomePanel(this.act, away.seconds, away.earned, () => this.modal.closeAll()), () => this.next()), "break_after_welcome_back");
    exposeDebug({ get world() { return self_.world; }, game: this, save: this.save });
    const self_ = this;
    this.platform.gameplayStart();
    requestAnimationFrame(this.loop);
  }

  // Popups wait for each other and for the open panel: one at a time, then the ad break that follows it (if one is due).
  private enqueue(show: () => void, breakId?: string): void { this.queue.push({ show, breakId }); if (!this.modal.open) this.next(); }
  private pendingBreak: string | undefined;
  private next(): void {
    if (this.pendingBreak) { const b = this.pendingBreak; this.pendingBreak = undefined; void this.ads.showMidgame(b, 0); }
    const q = this.queue.shift();
    if (q) { this.pendingBreak = q.breakId; q.show(); }
  }

  private newDay(now: number): void {
    const day = today(this.world.s, now);
    if (day === this.lastDay) return;
    this.lastDay = day; ensureQuests(this.world, day); touchStreak(this.world, day);
  }

  private canInput(): boolean { return !this.pause.paused && !this.modal.open; }
  private toggleMute(): void { const s = this.save.data.settings; s.muted = !s.muted; this.applySettings(); this.save.save(); }
  private applySettings(): void { const s = this.save.data.settings; this.audio.setVolumes(s); this.scene.fx.low = s.lowFx; this.hud.setMuted(s.muted); }
  private resetAll(): void { this.save.reset(); location.reload(); }
  private persist(): void { this.save.save(); this.dirty = false; this.lastSave = performance.now(); }

  private visibility(): void {
    if (document.hidden) { this.persist(); this.audio.hold(true); this.pause.hold("hidden"); return; }
    this.pause.release("hidden"); this.audio.hold(this.pause.paused);
    const d = this.save.data, away = returnFromAway(this.world, d.savedAtMs, Date.now());
    this.newDay(Date.now());
    if (away && away.seconds >= 60) this.enqueue(() => this.modal.show(() => welcomePanel(this.act, away.seconds, away.earned, () => this.modal.closeAll()), () => this.next()), "break_after_welcome_back");
    this.last = performance.now();
  }

  toast(text: string): void {
    const n = el("div", "toast", text); this.toasts.append(n); setTimeout(() => n.remove(), 2200);
    while (this.toasts.childElementCount > 2) this.toasts.firstElementChild?.remove();
  }

  private resize(): void {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = this.board.clientWidth || innerWidth, h = this.board.clientHeight || innerHeight;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.scene.resize(w, h, dpr);
  }

  /** Sound, effects, quests, popups for what just happened. */
  private events(evs: Ev[]): void {
    if (!evs.length) return;
    const a = this.audio, w = this.world;
    this.scene.consume(evs, w.s); countQuests(w, evs);
    for (const e of evs) {
      const kaching: Sfx = (e.price ?? 0) < 60 ? "kaching1" : (e.price ?? 0) < 400 ? "kaching2" : "kaching3";
      switch (e.k) {
        case "sold": a.play(kaching); a.play("coins"); this.dirty = true; break;
        case "spawn": a.play("bell"); a.play("request"); break;
        case "egg": a.play("wobble"); break;
        case "hatched": a.play("hatch"); a.play("squeak"); this.dirty = true; if (e.v === 2 || e.sp === "dragonling") { a.play("golden"); this.enqueue(() => this.modal.show(() => rarePanel(e.sp!, e.v ?? 0, () => this.modal.closeAll()), () => this.next()), "break_after_rare_hatch"); } break;
        case "bred": a.play("hearts"); break;
        case "upgrade": a.play("upgrade"); this.dirty = true; break;
        case "decor": a.play("decor"); this.dirty = true; break;
        case "market": a.play("coins"); this.dirty = true; break;
        case "missed": a.play("error"); break;
        case "discover": a.play("gem"); this.toast(t("newEntry", { name: species(e.sp!).name })); break;
        case "rep": a.play("rep"); this.dirty = true; this.enqueue(() => this.modal.show(() => repPanel(e.n!, () => this.modal.closeAll()), () => this.next()), e.n! >= 3 ? "break_after_rep_level_up" : undefined); break;
        default: break;
      }
    }
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    const w = this.world;
    if (!this.pause.paused) {
      this.acc += dt;
      let n = 0;
      while (this.acc >= STEP && n < 20) { w.step(); this.acc -= STEP; n++; this.events(w.events.splice(0)); }
      if (n >= 20) this.acc = 0;
    }
    if (now > this.nextCheck) {
      this.nextCheck = now + 500; this.newDay(Date.now());
      const day = w.s.day, tut = tutorial(w, this.sel, this.scene, this.act.panelsOpened);
      this.tut = tut; if (tut.done && !this.save.data.flags.tutorialDone) { this.save.data.flags.tutorialDone = true; this.dirty = true; }
      this.hud.update(w, { pulse: this.save.data.flags.tutorialDone ? undefined : tut.pulse, badge: { quests: claimable(w, day) } });
      if (this.queue.length && !this.modal.open) this.next();
    }
    if ((this.dirty && now - this.lastSave > 1500) || now - this.lastSave > 10000) this.persist();
    this.scene.hint = this.save.data.flags.tutorialDone ? null : this.tut.hint;
    this.scene.render(this.ctx, w, this.sel, this.pause.paused ? 0 : dt);
    requestAnimationFrame(this.loop);
  };
}
