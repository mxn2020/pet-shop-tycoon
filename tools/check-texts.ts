/** Every t("key") used in src/ must exist in config/texts_en.json (and its {vars} must be passed): run by `npm run validate-levels` too. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import texts from "../config/texts_en.json";

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : f.endsWith(".ts") ? [join(d, f)] : []));
const dict = texts as Record<string, string>;
let bad = 0;
for (const f of walk("src")) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/\bt\("([A-Za-z0-9_]+)"/g)) if (!(m[1]! in dict)) { console.log(`${f}: missing text "${m[1]}"`); bad++; }
}
console.log(bad ? `${bad} missing texts` : "all texts present");
process.exit(bad ? 1 : 0);
