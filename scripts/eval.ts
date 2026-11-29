/**
 * Field-level accuracy of the extractor on a fixtures file.
 * Usage: npm run eval [-- tests/fixtures/orders.json]
 * Add real (consented, de-identified) transcripts in private/ as the same JSON shape to measure true accuracy.
 */
import { readFileSync } from "node:fs";
import { extractOrder } from "../src/domain/extract";
import { scoreCard, type Expected } from "../src/domain/score";

const path = process.argv[2] ?? "tests/fixtures/orders.json";
const data = JSON.parse(readFileSync(path, "utf-8")) as { ref: string; cases: { id: string; text: string; expect: Expected }[] };
const ref = new Date(`${data.ref}T10:00:00`);

let total = 0;
let ok = 0;
let cardsPerfect = 0;
const byField = new Map<string, { ok: number; total: number }>();
const failures: string[] = [];

for (const c of data.cases) {
  const results = scoreCard(extractOrder(c.text, ref), c.expect);
  let perfect = true;
  for (const r of results) {
    const key = r.field.split(".")[0].split(":")[0];
    const f = byField.get(key) ?? { ok: 0, total: 0 };
    f.total++;
    total++;
    if (r.ok) { f.ok++; ok++; } else { perfect = false; failures.push(`${c.id} ${r.field}: got ${JSON.stringify(r.got)} want ${JSON.stringify(r.want)}`); }
    byField.set(key, f);
  }
  if (perfect) cardsPerfect++;
}

const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
console.log(`file: ${path}`);
console.log(`cards fully correct: ${cardsPerfect}/${data.cases.length} (${pct(cardsPerfect, data.cases.length)})`);
console.log(`fields correct: ${ok}/${total} (${pct(ok, total)})`);
for (const [k, v] of [...byField].sort()) console.log(`  ${k.padEnd(26)} ${v.ok}/${v.total}`);
if (failures.length) console.log(`\nfailures:\n  ${failures.join("\n  ")}`);
process.exitCode = failures.length ? 1 : 0;
