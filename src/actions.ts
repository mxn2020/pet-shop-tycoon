import type { AdsService } from "./ads/ads";
import type { AudioService, Sfx } from "./audio/audio";
import { CFG, species, t } from "./core/config";
import { isMatch, petValue } from "./sim/economy";
import type { Cmd } from "./sim/types";
import type { World } from "./sim/world";
import type { SaveService } from "./save/save";
import { today } from "./meta/day";
import { decorPanel } from "./ui/decor";
import type { Hud, Panel } from "./ui/hud";
import { indexPanel } from "./ui/indexPanel";
import type { UiCtx } from "./ui/icons";
import { marketPanel } from "./ui/market";
import type { Modal } from "./ui/modal";
import { confirmPanel, eggPanel, pickerPanel } from "./ui/popups";
import { questsPanel } from "./ui/quests";
import { settingsPanel } from "./ui/settings";
import { upgradesPanel } from "./ui/upgrades";
import type { Hit, Sel } from "./view/scene";

export interface Deps { world: World; save: SaveService; audio: AudioService; ads: AdsService; modal: Modal; hud: Hud; sel: Sel; toast(s: string): void; applySettings(): void; resetAll(): void }

/** What the player does: every tap, drop and shortcut ends here and becomes a command to the world (plus its sound, its error toast, its panel). */
export class Actions implements UiCtx {
  panelsOpened = new Set<string>();
  constructor(private d: Deps) {}
  get world(): World { return this.d.world; }
  get ads(): AdsService { return this.d.ads; }
  refresh(): void { this.d.modal.refresh(); }
  close(): void { this.d.modal.closeAll(); }
  toast(s: string): void { this.d.toast(s); }
  save(): void { this.d.save.save(); }
  play(n: Sfx | "click" | "error" | "gem" | "decor" | "upgrade" | "quest"): void { this.d.audio.play(n as Sfx); }

  cmd(c: Cmd): boolean { const r = this.world.apply(c); if (!r.ok) this.play("error"); return r.ok; }

  open(p: Panel): void {
    const d = this.d, day = today(this.world.s, Date.now());
    this.panelsOpened.add(p); this.play("click");
    const make: Record<Panel, () => HTMLElement> = {
      market: () => marketPanel(this), upgrades: () => upgradesPanel(this), decor: () => decorPanel(this), index: () => indexPanel(this), quests: () => questsPanel(this, day),
      settings: () => settingsPanel(d.save, () => d.applySettings(), () => d.modal.closeAll(), () => d.resetAll()),
    };
    d.modal.show(make[p], undefined, true);
  }

  /** Sell `petId` to `custId`. The last adult of a species asks first. */
  sellTo(custId: number, petId: number): void {
    const w = this.world, c = w.s.custs.find((x) => x.id === custId), p = w.petById(petId);
    if (!c || !p) return;
    if (!isMatch(c, p)) { this.play("error"); this.toast(p.adult ? t("wrongPet", { name: species(c.sp).name }) : t("stillGrowing")); return; }
    const adults = w.s.pets.filter((q) => q.sp === p.sp && q.adult).length;
    const go = (): void => { this.d.sel.cust = null; this.d.sel.pet = null; this.cmd({ c: "sell", customer: custId, pet: petId }); };
    if (CFG.game.lastAdultConfirm && adults <= 1) this.d.modal.show(() => confirmPanel(t("lastAdult", { name: species(p.sp).name }), () => { this.d.modal.closeAll(); go(); }, () => this.d.modal.closeAll()), undefined, true);
    else go();
  }

  /** Space: sell the best matching pet to the first waiting customer that has one. */
  spaceSell(): void {
    const w = this.world;
    for (const c of [...w.s.custs].sort((a, b) => a.pos - b.pos)) {
      const best = w.s.pets.filter((p) => isMatch(c, p) && p.den < 0).sort((a, b) => petValue(b) - petValue(a))[0];
      if (best) { this.sellTo(c.id, best.id); return; }
    }
    this.play("error"); this.toast(t("noMatch"));
  }

  breedBest(): void {
    const r = this.world.apply({ c: "breedBest" });
    if (!r.ok) { this.play("error"); this.toast(r.reason === "noden" ? t("denBusy") : t("noPair")); } else this.play("click");
  }

  /** A tap (not a drag) on something in the shop. */
  tap(h: Hit | null): void {
    const w = this.world, s = this.d.sel;
    if (!h) { s.cust = null; s.pet = null; return; }
    if (h.kind === "cust") {
      if (s.pet !== null) { this.sellTo(h.id!, s.pet); return; }
      s.cust = s.cust === h.id ? null : h.id!; this.play("click"); return;
    }
    if (h.kind === "pet") {
      const p = w.petById(h.id!)!;
      if (!p.adult) { this.play("click"); this.toast(t("growsIn", { n: Math.ceil(p.t / 10) })); return; }
      if (s.cust !== null) { this.sellTo(s.cust, p.id); return; }
      s.pet = s.pet === p.id ? null : p.id; this.play("click"); return;
    }
    if (h.kind === "den") {
      if (s.pet !== null) { if (this.cmd({ c: "pair", den: h.index!, pet: s.pet })) s.pet = null; return; }
      const d = w.s.dens[h.index!]!;
      if (d.a >= 0 && d.b >= 0) { this.toast(t("breeding")); return; }
      this.d.modal.show(() => pickerPanel(this, h.index!), undefined, true); this.play("click"); return;
    }
    if (h.kind === "egg") { this.d.modal.show(() => eggPanel(this, h.id!), undefined, true); this.play("click"); return; }
    if (h.kind === "habEmpty") { this.open("market"); return; }
    if (h.kind === "habLocked") { this.open("upgrades"); return; }
    if (h.kind === "door") { this.play("click"); this.toast(t("comingSoon")); return; }
    this.toast(t("hatchHere"));
  }

  /** A drag of a pet released over `target`: on a customer it sells, on a den it pairs. */
  drop(petId: number, target: Hit | null): void {
    this.d.sel.drag = null;
    if (!target) return;
    if (target.kind === "cust") this.sellTo(target.id!, petId);
    else if (target.kind === "den") this.cmd({ c: "pair", den: target.index!, pet: petId });
  }
}
