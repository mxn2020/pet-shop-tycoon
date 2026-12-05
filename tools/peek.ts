/** Dev helper: print the bot's shop every few minutes. Usage: npx tsx tools/peek.ts [seed] [minutes] */
import { World } from "../src/sim/world";
import { runBot } from "./bot";

const seed = Number(process.argv[2] ?? 1), minutes = Number(process.argv[3] ?? 30);
const w = new World(World.fresh(seed), seed);
for (let m = 1; m <= minutes; m++) {
  runBot(w, 60, { reaction: 3 });
  const s = w.s;
  if (m <= 3 || m % 10 === 0) console.log(`${m}m coins ${s.coins} gems ${s.gems} rep ${s.rep} sold ${s.stats.sold} missed ${s.stats.missed} pets ${s.pets.map((p) => `${p.sp[0]}${p.adult ? "" : "b"}${p.v || ""}`).join(",")} eggs ${s.eggs.length} custs ${s.custs.map((c) => c.sp).join(",")} up ${JSON.stringify(s.up)} ips ${s.ips.toFixed(2)}`);
}
