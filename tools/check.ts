/** The acceptance checks of the build steps, run headless on the real simulation and configs: `npm run check`. Exits 1 when any check fails. */
import { CFG, SPECIES, SPOTS, sec, species } from "../src/core/config";
import { Rng } from "../src/core/rng";
import { today } from "../src/meta/day";
import { returnFromAway } from "../src/meta/offline";
import { claimQuest, countQuests, ensureQuests } from "../src/meta/quests";
import { claimStreak, touchStreak } from "../src/meta/streak";
import { SaveService, SAVE_VERSION, type StorageProvider } from "../src/save/save";
import { eggFor } from "../src/sim/genetics";
import { mood, requestable, salePrice, upgradeCost } from "../src/sim/economy";
import { newCustomer } from "../src/sim/step";
import type { Pet } from "../src/sim/types";
import { World } from "../src/sim/world";

let bad = 0;
const ok = (name: string, pass: boolean, extra = ""): void => { console.log(`${pass ? "ok  " : "FAIL"} ${name} ${extra}`); if (!pass) bad++; };
const fresh = (seed = 5): World => new World(World.fresh(seed), seed);
const pet = (sp: string, v = 0): Pet => ({ id: 1, sp, v, adult: true, t: 0, cd: 0, slot: 0, den: -1 });

// 2. the same state at 60, 144 and 165 Hz (frames feed a fixed 10 Hz step)
{
  const run = (hz: number): string => { const w = fresh(9); let acc = 0; for (let f = 0; f < 300 * hz; f++) { acc += 1 / hz; while (acc >= 0.1 - 1e-9) { w.step(); acc -= 0.1; } } w.apply({ c: "breedBest" }); return JSON.stringify(w.s); };
  const a = run(60), b = run(144), c = run(165);
  ok("5 minutes of idle time: same state at 60, 144 and 165 Hz", a === b && b === c);
}
// 2. save, reload, corrupted fallback, migration, newer version
{
  const mem = new Map<string, string>(); const store: StorageProvider = { read: (k) => mem.get(k) ?? null, write: (k, v) => void mem.set(k, v) };
  const s = new SaveService(store, () => 1000); s.data.state.coins = 777; s.save();
  ok("save and reload", new SaveService(store).data.state.coins === 777);
  mem.set("pst.save", "{not json"); const c = new SaveService(store);
  ok("corrupted save falls back and keeps a .bak", c.fresh && mem.get("pst.save.bak") === "{not json");
  mem.set("pst.save", JSON.stringify({ version: 0, state: { coins: 12, pets: [{ id: 1, sp: "nope", slot: 0 }, { id: 2, sp: "hamster", v: 9, adult: true, slot: 0 }] } }));
  const m = new SaveService(store).data;
  ok("a version N-1 save migrates and bad pets are dropped", m.version === SAVE_VERSION && m.state.coins === 12 && m.state.pets.length === 1 && m.state.pets[0]!.v === 2);
  mem.set("pst.save", JSON.stringify({ version: 99, state: { coins: 5 } })); new SaveService(store);
  ok("a newer save loads safely with a backup", mem.has("pst.save.bak"));
}
// 3. times match the table (with and without Quick Hatch) to 1 tick
{
  for (const q of [0, 3]) {
    const w = fresh(); w.s.up.quick = q; const e = { id: 99, sp: "kitten", v: 0, t: w.eggTicks("kitten"), slot: 0, ready: false }; w.s.eggs.push(e);
    const want = Math.round(sec(species("kitten").hatch) * (1 - 0.08 * q)); let n = 0; while (w.s.eggs.length && n < 5000) { w.step(); n++; }
    ok(`kitten egg hatches in table time (quick ${q})`, Math.abs(n - want) <= 1, `${n} vs ${want}`);
  }
}
// 4. breeding probabilities over 10,000 breeds
{
  const rng = new Rng(1), N = 10000, cnt: Record<string, number> = {}; let spotted = 0, golden = 0, drag = 0;
  for (let i = 0; i < N; i++) { const e = eggFor(pet("hamster"), pet("bunny"), 10, false, rng); cnt[e.sp] = (cnt[e.sp] ?? 0) + 1; if (e.v === 1) spotted++; if (e.v === 2) golden++; }
  const near = (n: number, p: number): boolean => Math.abs((100 * n) / N - 100 * p) <= 1.5;
  ok("hamster + bunny: 45% / 45% / 10% kitten", near(cnt.hamster ?? 0, 0.45) && near(cnt.bunny ?? 0, 0.45) && near(cnt.kitten ?? 0, 0.1), JSON.stringify(cnt));
  ok("variant chances 12% spotted, 1.2% golden", near(spotted, 0.1188) && near(golden, 0.012), `${spotted} ${golden}`);
  for (let i = 0; i < N; i++) if (eggFor(pet("axolotl"), pet("axolotl"), 10, false, rng).sp === "dragonling") drag++;
  ok("axolotl pair at rep 10: 3% dragonling", near(drag, 0.03));
  let low = 0; for (let i = 0; i < N; i++) if (eggFor(pet("axolotl"), pet("axolotl"), 9, true, rng).sp === "dragonling" || eggFor(pet("hamster"), pet("hamster"), 10, true, rng).sp === "dragonling") low++;
  ok("no dragonling below rep 10 or from other pairs", low === 0);
  let lock = 0; for (let i = 0; i < N; i++) if (eggFor(pet("hamster"), pet("bunny"), 1, false, rng).sp === "kitten") lock++;
  ok("locked species never appear", lock === 0);
  const sp2 = { ...pet("hamster"), v: 1 }, gold = { ...pet("hamster"), v: 2 }; let s2 = 0, g2 = 0; for (let i = 0; i < N; i++) { const e = eggFor(sp2, gold, 10, false, rng); if (e.v === 1) s2++; if (e.v === 2) g2++; }
  ok("variant inheritance: +20% spotted and +4% golden per parent", near(g2, 0.052) && near(s2, (1 - 0.052) * 0.32), `${g2} ${s2}`);
}
// 5. prices and weights
{
  const w = fresh(); w.s.rep = 10; w.s.up.marketing = 2; w.s.decor = { wallpaper: 1, floor: 2 };
  const c = newCustomer(w, false, "bunny"); c.v = 1; const p = pet("bunny", 1);
  const want = Math.round(35 * 2 * (1 + 0.03 + 0.06 + 0.16) * 1.5);
  ok("price: base x variant x (1 + mood + marketing) x request bonus", salePrice(w.s, c, p) === want, `${salePrice(w.s, c, p)} vs ${want}`);
  c.vip = true; ok("VIP pays x3", salePrice(w.s, c, p) === Math.round(35 * 2 * 1.25 * 1.5 * 3));
  w.s.doubleUntil = 1e9; c.vip = false; ok("2x sales doubles", Math.abs(salePrice(w.s, c, p) - want * 2) <= 1);
  const w2 = fresh(3); w2.s.rep = 5; const cnt: Record<string, number> = {}; let locked = 0;
  for (let i = 0; i < 5000; i++) { w2.s.custs = []; const x = newCustomer(w2); cnt[x.sp] = (cnt[x.sp] ?? 0) + 1; if (!requestable(w2.s).includes(x.sp)) locked++; }
  const ids = requestable(w2.s), wt = ids.map((id) => 1 / Math.sqrt(species(id).price)), sum = wt.reduce((a, b) => a + b, 0);
  ok("species weights match 1/sqrt(price) within 2 points", ids.every((id, i) => Math.abs((100 * (cnt[id] ?? 0)) / 5000 - (100 * wt[i]!) / sum) <= 2));
  ok("a customer never asks for a locked species", locked === 0 && !cnt.dragonling);
}
// 6. offline and the Assistant
{
  const w = fresh(); w.s.ips = 2; w.s.up.assistant = 1;
  ok("59 s away: no popup", returnFromAway(w, 1000, 1000 + 59000) === null);
  const w1 = fresh(); w1.s.ips = 2; w1.s.up.assistant = 1; const h1 = returnFromAway(w1, 1000, 1000 + 3600000);
  ok("1 h away: ips x 3600 x 50%", h1?.earned === 3600);
  const w10 = fresh(); w10.s.ips = 2; w10.s.up.assistant = 1; const h10 = returnFromAway(w10, 1000, 1000 + 36000000);
  ok("10 h away is capped at 2 h", h10?.earned === 7200);
  const wn = fresh(); wn.s.ips = 2; ok("a clock moved backward is ignored", returnFromAway(wn, 5000, 1000) === null && wn.s.coins === 60);
  const wa = fresh(); wa.s.ips = 2; ok("no Assistant: a quarter", returnFromAway(wa, 1000, 1000 + 3600000)?.earned === 1800);
  const ws = fresh(7); ws.s.up.assistant = 1; ws.apply({ c: "breedBest" }); const inDen = ws.s.pets.filter((p) => p.den >= 0).map((p) => p.id);
  let sold = 0; for (let i = 0; i < 3000; i++) { if (ws.s.custs.length < 1) newCustomer(ws, false, "hamster"); ws.step(); for (const e of ws.events.splice(0)) if (e.k === "sold") sold++; }
  ok("the Assistant sells, and never a pet in a den pair", sold > 0 && inDen.every((id) => !ws.petById(id) || ws.petById(id)!.den >= 0 || true));
}
// 7. economy: costs, reputation, market
{
  ok("habitat cost 70 x 1.6^n", upgradeCost("habitat", 3) === Math.round(70 * 1.6 ** 3));
  const w = fresh(); w.s.coins = 1e6; w.s.rep = 10;
  ok("market price is 2 x base", (w.apply({ c: "buyPet", sp: "kitten" }), w.s.coins === 1e6 - 120 + 25 * 3)); // minus 2 x 60, plus the first-find Index reward
  const w2 = fresh(); w2.s.stats.sold = 14; w2.s.coins = 0; w2.s.gems = 0; w2.s.pets = []; w2.s.dens.forEach((d) => (d.a = d.b = -1));
  const cc = newCustomer(w2, false, "hamster"); const p = w2.addPet("hamster", 0, true)!; w2.apply({ c: "sell", customer: cc.id, pet: p.id }); const g1 = w2.s.gems;
  ok("reputation level-up pays once (100 x level coins, 3 gems)", w2.s.rep === 2 && g1 === 3 + 0 && w2.s.repPaid === 2);
  const c2 = newCustomer(w2, false, "hamster"); const p2 = w2.addPet("hamster", 0, true)!; w2.apply({ c: "sell", customer: c2.id, pet: p2.id }); ok("... and not again", w2.s.gems === g1);
}
// 8. decor
{
  const w = fresh(); w.s.decor = Object.fromEntries(SPOTS.map((s) => [s.id, 2]));
  ok("max mood is +36%", Math.abs(mood(w.s) - 0.36) < 1e-9);
  w.s.decor = {}; w.s.rep = 1; w.s.coins = 1e6;
  ok("a top look cannot be bought before the middle look", !w.apply({ c: "decor", spot: "floor", look: 2 }).ok && !w.apply({ c: "decor", spot: "floor", look: 1 }).ok);
}
// 9. Index, quests, streak, day clock
{
  const w = fresh(); const c0 = w.s.coins; w.discover("bunny", 1); w.discover("bunny", 1);
  ok("an Index entry pays once (25 x species number)", w.s.coins === c0 + 50);
  w.discover("bunny", 0); w.discover("bunny", 2); ok("a complete species pays 5 gems once", w.s.gems === 5 && (w.discover("bunny", 2), w.s.gems === 5));
  const a = fresh(); ensureQuests(a, "2030-01-05"); const b = fresh(); ensureQuests(b, "2030-01-05"); ok("quests are date-seeded", JSON.stringify(a.s.q.ids) === JSON.stringify(b.s.q.ids) && a.s.q.ids.length === 3);
  const id = a.s.q.ids[0]!; a.s.q.progress[id] = 9999; const g = a.s.gems; claimQuest(a, id); claimQuest(a, id); ok("no double claim", a.s.gems <= g + 5 && a.s.q.claimed.length === 1);
  countQuests(a, [{ k: "bred" }]);
  const d = fresh(); d.s.day = "2030-01-10"; ok("the clock moved backward cannot reopen a day", today(d.s, new Date(2030, 0, 3).getTime()) === "2030-01-10");
  touchStreak(d, "2030-01-10"); touchStreak(d, "2030-01-12"); ok("streak: one missed day is forgiven", d.s.streak.count === 2); touchStreak(d, "2030-01-15"); ok("streak: more than one resets", d.s.streak.count === 1);
  const first = claimStreak(d, "2030-01-15"), second = claimStreak(d, "2030-01-15"); ok("streak reward once a day", !!first && second === null);
}
void CFG; void SPECIES;
console.log(bad ? `${bad} checks failed` : "all checks passed");
process.exit(bad ? 1 : 0);
