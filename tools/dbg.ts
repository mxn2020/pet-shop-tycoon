import { World } from "../src/sim/world";
import { runBot } from "./bot";
const w = new World(World.fresh(1), 1); runBot(w, 300, { reaction: 3 });
console.log(JSON.stringify({ pets: w.s.pets.length, eggs: w.s.eggs, dens: w.s.dens, custs: w.s.custs.map((c) => c.sp), coins: w.s.coins, up: w.s.up, hab: w.habitatCount }));
console.log(JSON.stringify(w.apply({ c: "buyPet", sp: "hamster" })));
