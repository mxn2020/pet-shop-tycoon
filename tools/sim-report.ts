/** Plays the average-player bot on the real configs and prints the time to each milestone and income over time; writes docs/sim-report.txt. Usage: npm run sim-report [hours] [runs] */
import { mkdirSync, writeFileSync } from "node:fs";
import { World } from "../src/sim/world";
import { runBot, type Mile } from "./bot";

const hours = Number(process.argv[2] ?? 4), runs = Number(process.argv[3] ?? 5);
const out: string[] = [];
const log = (s: string): void => { out.push(s); console.log(s); };
const fmt = (n: number): string => (n < 3600 ? `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}` : `${(n / 3600).toFixed(2)} h`);

function median(xs: number[]): number { const a = [...xs].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]!; }

function scenario(label: string, o: { reaction: number; hamsterOnly?: boolean }, secs: number): void {
  const all: Array<Map<string, number>> = [], income: number[][] = [], reps: number[] = [];
  for (let i = 0; i < runs; i++) {
    const w = new World(World.fresh(1000 + i), 1000 + i), marks: Mile[] = [], line: number[] = [];
    let done = 0;
    while (done < secs) { const step = Math.min(300, secs - done); runBot(w, step, o, marks); done += step; line.push(w.s.ips); }
    all.push(new Map(marks.map((m) => [m.name, m.at]))); income.push(line); reps.push(w.s.rep);
  }
  log(`\n== ${label} (${runs} runs, ${hours} h) ==`);
  const names = [...new Set(all.flatMap((m) => [...m.keys()]))];
  const order = (n: string): number => median(all.map((m) => m.get(n)).filter((x): x is number => x !== undefined));
  for (const n of names.sort((a, b) => order(a) - order(b))) {
    const got = all.map((m) => m.get(n)).filter((x): x is number => x !== undefined);
    log(`${n.padEnd(18)} ${fmt(median(got)).padStart(8)}  (${got.length}/${runs} runs)`);
  }
  log(`income per second every 5 min (median): ` + income[0]!.map((_, k) => median(income.map((r) => r[k] ?? 0)).toFixed(1)).filter((_, k) => k % 6 === 5 || k < 3).join(" "));
  log(`final reputation: ${reps.join(", ")}`);
}

log("Pace targets (C.7): 0:30 first sale+hatch, 2:00 6 sales, 5:00 rep 2, 10:00 rep 3-4 + assistant, 15:00 rep 4-5, 20:00 rep 5, 3-4 h rep 10 + all decor");
scenario("average player (reaction 3 s)", { reaction: 3 }, hours * 3600);
scenario("slow player (reaction 8 s)", { reaction: 8 }, hours * 3600);
scenario("hamsters only (must stall)", { reaction: 3, hamsterOnly: true }, Math.min(hours, 2) * 3600);
mkdirSync("docs", { recursive: true }); writeFileSync("docs/sim-report.txt", out.join("\n") + "\n");
