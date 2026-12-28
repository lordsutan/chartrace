#!/usr/bin/env node
// ChartRace CLI — validate a CSV, inspect the race, render preview frames.
// Usage:
//   node tools/chartrace.mjs validate data.csv
//   node tools/chartrace.mjs stats data.csv
//   node tools/chartrace.mjs frame data.csv --at 2018.5 --out frame.svg [--title "..."] [--theme midnight] [--top 8] [--unit "%"]
import { readFileSync, writeFileSync } from "node:fs";
import { parseCSV, frameAt, stats } from "./race.mjs";
import { layout, toSVG } from "./frame.mjs";

const [cmd, file, ...rest] = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = rest.indexOf("--" + name);
  return i >= 0 ? rest[i + 1] : fallback;
};
if (!cmd || !file) {
  console.error("Usage: chartrace <validate|stats|frame> data.csv [--at 2018.5 --out frame.svg]");
  process.exit(1);
}
let model;
try {
  model = parseCSV(readFileSync(file, "utf8"));
} catch (e) {
  console.error("✗ " + e.message);
  process.exit(1);
}

if (cmd === "validate") {
  const s = stats(model);
  console.log(`✓ ${s.entities} entities × ${s.periods} periods (${s.from} → ${s.to})`);
  console.log(`  final leader: ${s.finalLeader} · leader changes: ${s.leaderChanges}`);
} else if (cmd === "stats") {
  console.log(JSON.stringify(stats(model), null, 2));
} else if (cmd === "frame") {
  const at = Number(arg("at", model.periods[model.periods.length - 1]));
  const out = arg("out", "frame.svg");
  const frame = frameAt(model, at);
  const L = layout(frame, {
    title: arg("title", ""),
    theme: arg("theme", "paper"),
    topN: Number(arg("top", 10)),
    unit: arg("unit", ""),
    width: Number(arg("width", 1280)),
    height: Number(arg("height", 720)),
  });
  writeFileSync(out, toSVG(L));
  console.log(`✓ ${out} — ${frame.periodLabel}, leader: ${frame.rows[0].name} (${frame.rows[0].value.toFixed(1)})`);
} else {
  console.error(`Unknown command "${cmd}". Use validate, stats, or frame.`);
  process.exit(1);
}
