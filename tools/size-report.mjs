// Prints the size of every file in dist/ (raw and gzip). Run after `npm run build`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
let total = 0;
for (const f of walk("dist")) {
  const raw = readFileSync(f), gz = gzipSync(raw).length;
  total += gz;
  console.log(`${f.padEnd(40)} ${(raw.length / 1024).toFixed(1).padStart(8)} kB  gzip ${(gz / 1024).toFixed(1).padStart(7)} kB`);
}
console.log(`total gzip ${(total / 1024).toFixed(1)} kB`);
