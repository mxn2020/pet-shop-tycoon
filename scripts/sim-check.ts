import { breedBest } from "../src/sim/breed";
import { createGame } from "../src/sim/create";
import { step } from "../src/sim/tick";

const state = createGame(1_700_000_000_000);
const eggsBefore = state.eggs.length;
const started = breedBest(state);
if (!started) {
  throw new Error("breed did not start");
}
const den = state.dens[0];
if (!den || den.a === 0) {
  throw new Error("den pair missing");
}
for (let i = 0; i < 20; i += 1) {
  step(state, 0.1);
}
if (state.eggs.length <= eggsBefore) {
  throw new Error("breed timer did not produce an egg");
}
if (state.day.bred < 1) {
  throw new Error("breed count did not change");
}
console.log(`sim-check ok eggs=${state.eggs.length} coins=${state.coins}`);
