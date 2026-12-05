import { CFG, SPOTS, UPGRADES, sec, species, upgrade } from "../core/config";
import { denCount, isMatch, salePrice, unlocked, upgradeCost } from "./economy";
import { bestPair, canPair } from "./genetics";
import { newCustomer } from "./step";
import { OK, no, type Cmd, type Cust, type Pet, type Result } from "./types";
import type { World } from "./world";

const REP = CFG.reputation;

/** The reputation level for a number of pets sold (the thresholds are the sales needed for each level). */
export const repFor = (sold: number): number => REP.thresholds.filter((t) => sold >= t).length;

/** A pet leaves the shop: out of its den pair too (the pair is cancelled). */
function removePet(w: World, p: Pet): void {
  const s = w.s;
  for (const d of s.dens) if (d.a === p.id || d.b === p.id) { for (const id of [d.a, d.b]) { const o = w.petById(id); if (o) o.den = -1; } d.a = -1; d.b = -1; d.t = 0; }
  s.pets = s.pets.filter((x) => x.id !== p.id);
}

/** Pay for a sale: price, a tip now and then, a gem for a Golden pet, and the reputation level-ups it may cause. */
export function sellPet(w: World, c: Cust, p: Pet, auto = false): Result {
  const s = w.s;
  if (!isMatch(c, p)) return no("nomatch");
  let price = salePrice(s, c, p), tip = false;
  if (w.rng.chance(CFG.game.tipChance)) { price += Math.round(price * CFG.game.tipBonus); tip = true; }
  s.coins += price; s.stats.earned += price; s.ipsCur += price; s.stats.sold++; s.stats.serveRun++;
  s.stats.bestRun = Math.max(s.stats.bestRun, s.stats.serveRun);
  if (p.v === 2) { s.gems += 1; s.stats.golden++; w.emit({ k: "golden", sp: p.sp, price }); }
  s.custs = s.custs.filter((x) => x.id !== c.id);
  removePet(w, p);
  w.emit({ k: "sold", sp: p.sp, v: p.v, id: c.id, price, tip, vip: c.vip, auto, slot: p.slot, n: c.pos });
  const level = Math.min(REP.thresholds.length, repFor(s.stats.sold));
  s.rep = Math.max(s.rep, level);
  while (s.repPaid < s.rep) { s.repPaid++; s.coins += REP.coinsPerLevel * s.repPaid; s.gems += REP.gems; w.emit({ k: "rep", n: s.repPaid }); }
  return OK;
}

export function applyCmd(w: World, cmd: Cmd): Result {
  const s = w.s;
  switch (cmd.c) {
    case "sell": {
      const c = s.custs.find((x) => x.id === cmd.customer), p = w.petById(cmd.pet);
      return c && p ? sellPet(w, c, p, cmd.auto) : no("gone");
    }
    case "pair": {
      const d = s.dens[cmd.den], p = w.petById(cmd.pet);
      if (!d || cmd.den >= denCount(s) || !p || !p.adult || p.cd > 0 || p.den >= 0 || d.out) return no("busy");
      if (d.a >= 0 && d.b >= 0) return no("busy");
      if (d.a < 0) { d.a = p.id; p.den = cmd.den; return OK; }
      const a = w.petById(d.a)!;
      if (!canPair(a, p)) return no("tiergap");
      d.b = p.id; p.den = cmd.den; d.t = sec(CFG.game.breedSec);
      w.emit({ k: "den", slot: cmd.den });
      return OK;
    }
    case "unpair": {
      const d = s.dens[cmd.den];
      if (!d || (d.a >= 0 && d.b >= 0 && d.t <= 0)) return no("busy");
      for (const id of [d.a, d.b]) { const o = w.petById(id); if (o) o.den = -1; }
      d.a = -1; d.b = -1; d.t = 0;
      return OK;
    }
    case "breedBest": {
      const di = s.dens.findIndex((d, i) => i < denCount(s) && d.a < 0 && d.b < 0 && !d.out);
      const pair = bestPair(s.pets);
      if (di < 0) return no("noden");
      if (!pair) return no("nopair");
      applyCmd(w, { c: "pair", den: di, pet: pair[0].id });
      return applyCmd(w, { c: "pair", den: di, pet: pair[1].id });
    }
    case "buyPet": {
      const sp = species(cmd.sp), cost = sp.price * CFG.game.market.mult;
      if (!unlocked(s).includes(sp.id) || sp.mutationOnly) return no("locked");
      if (s.coins < cost) return no("coins");
      if (s.tick - (s.market[sp.id] ?? -1e9) < sec(CFG.game.market.cooldownSec)) return no("cooldown");
      if (w.freeHabitat() < 0) return no("full");
      s.coins -= cost; s.market[sp.id] = s.tick; w.addPet(sp.id, 0, true); w.emit({ k: "market", sp: sp.id });
      return OK;
    }
    case "upgrade": {
      const u = upgrade(cmd.id), lv = s.up[u.id] ?? 0;
      if (!UPGRADES.some((x) => x.id === u.id) || lv >= u.levels) return no("max");
      const cost = upgradeCost(u.id, lv);
      if (s.coins < cost) return no("coins");
      s.coins -= cost; s.up[u.id] = lv + 1; w.emit({ k: "upgrade", what: u.id, n: lv + 1 });
      return OK;
    }
    case "decor": {
      const sp = SPOTS.find((x) => x.id === cmd.spot), cur = s.decor[cmd.spot] ?? 0;
      if (!sp || cmd.look !== cur + 1 || cmd.look > 2) return no("order");
      const look = sp.looks[cmd.look]!;
      if (s.rep < look.minRep) return no("rep");
      if (s.coins < look.cost) return no("coins");
      s.coins -= look.cost; s.decor[cmd.spot] = cmd.look; w.emit({ k: "decor", what: cmd.spot, n: cmd.look });
      return OK;
    }
    case "warm": {
      const e = s.eggs.find((x) => x.id === cmd.egg);
      if (!e) return no("gone");
      if (s.gems < CFG.game.gems.eggWarmer) return no("gems");
      if (!w.hatch(e)) return no("full");
      s.gems -= CFG.game.gems.eggWarmer; w.emit({ k: "warm" });
      return OK;
    }
    case "vip": {
      if (s.gems < CFG.game.gems.vip) return no("gems");
      if (s.custs.length >= CFG.game.queue) return no("queue");
      s.gems -= CFG.game.gems.vip; newCustomer(w, true);
      return OK;
    }
    case "vipFree": {
      if (s.custs.length >= CFG.game.queue) return no("queue");
      newCustomer(w, true);
      return OK;
    }
    case "charm": {
      if (s.gems < CFG.game.gems.charm) return no("gems");
      s.gems -= CFG.game.gems.charm; s.charmUntil = s.tick + sec(CFG.game.charmSec);
      return OK;
    }
    case "instantAll": {
      for (const e of [...s.eggs]) w.hatch(e);
      for (const p of s.pets) if (!p.adult) { p.adult = true; p.t = 0; w.emit({ k: "grown", sp: p.sp, id: p.id }); }
      return OK;
    }
    case "doubleSales": { s.doubleUntil = s.tick + sec(CFG.game.doubleSalesSec); return OK; }
  }
}
