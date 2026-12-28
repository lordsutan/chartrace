import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCSV, frameAt, stats, formatValue, SAMPLES } from "../tools/race.mjs";
import { layout, toSVG } from "../tools/frame.mjs";

test("long and wide CSV parse to the same model", () => {
  const long = parseCSV("name,year,value\nA,2000,10\nA,2001,30\nB,2000,20\nB,2001,25");
  const wide = parseCSV("name,2000,2001\nA,10,30\nB,20,25");
  assert.deepEqual(long.periods, wide.periods);
  assert.deepEqual(long.entities.map((e) => e.values), wide.entities.map((e) => e.values));
});

test("quoted names and gap carry-forward", () => {
  const m = parseCSV('name,year,value\n"Korea, South",2000,5\n"Korea, South",2002,9\nJapan,2000,7\nJapan,2001,8\nJapan,2002,6');
  const korea = m.entities.find((e) => e.name === "Korea, South");
  assert.deepEqual(korea.values, [5, 5, 9]);
});

test("interpolation midpoint and rank glide", () => {
  const m = parseCSV("name,2000,2001\nA,0,100\nB,100,0");
  const mid = frameAt(m, 2000.5);
  const a = mid.rows.find((r) => r.name === "A");
  const b = mid.rows.find((r) => r.name === "B");
  assert.equal(a.value, 50);
  assert.equal(a.slot, 0.5);
  assert.equal(b.slot, 0.5);
  assert.equal(frameAt(m, 2001).rows[0].name, "A");
});

test("stats counts leader changes and climber", () => {
  const s = stats(parseCSV(SAMPLES.kingdoms.csv));
  assert.equal(s.entities, 6);
  assert.equal(s.finalLeader, "Corvath");
  assert.ok(s.leaderChanges >= 1);
  assert.equal(s.biggestClimber.name, "Falkreach");
});

test("SVG frame contains leader, title, period; values format compactly", () => {
  const m = parseCSV(SAMPLES.languages.csv);
  const svg = toSVG(layout(frameAt(m, 2024), { title: "Languages" }));
  assert.ok(svg.includes("Python"));
  assert.ok(svg.includes("Languages"));
  assert.ok(svg.includes("2024"));
  assert.equal(formatValue(1_250_000), "1.3M");
  assert.equal(formatValue(42), "42");
});

test("player inlines the same samples as the CLI", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const key of Object.keys(SAMPLES)) assert.ok(html.includes(key + ":"), key);
  assert.ok(html.includes("Kingdoms' gold"));
});
