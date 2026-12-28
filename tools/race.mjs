// ChartRace core: CSV parsing + interpolation model.
// No dependencies. The browser player inlines this exact file (see
// tools/build-player.mjs), so the CLI and the player can never drift apart.

export const PALETTE = [
  "#e4572e", "#2e86ab", "#f2b134", "#4caf7d", "#8e5ea2", "#e56399",
  "#3d5a80", "#98c1d9", "#ee6c4d", "#6a994e", "#bc4749", "#577590",
];

// Accepts two CSV shapes:
//   long: name,year,value  (header names flexible: entity/name, year/date/time/period, value)
//   wide: name,2000,2001,2002  (first column is the entity, rest are periods)
export function parseCSV(text) {
  const rows = text.trim().split(/\r?\n/).filter((l) => l.trim() !== "")
    .map((line) => splitRow(line));
  if (rows.length < 2) throw new Error("CSV needs a header row and at least one data row.");
  const header = rows[0].map((h) => h.trim());
  const lower = header.map((h) => h.toLowerCase());
  const nameIdx = lower.findIndex((h) => ["name", "entity", "label", "category"].includes(h));
  const timeIdx = lower.findIndex((h) => ["year", "date", "time", "period"].includes(h));
  const valueIdx = lower.findIndex((h) => ["value", "count", "amount", "score"].includes(h));

  const data = new Map(); // name -> Map(period -> value)
  const periods = new Set();
  const put = (name, period, value) => {
    if (!name || !Number.isFinite(period) || !Number.isFinite(value)) return;
    if (!data.has(name)) data.set(name, new Map());
    data.get(name).set(period, value);
    periods.add(period);
  };

  if (nameIdx >= 0 && timeIdx >= 0 && valueIdx >= 0) {
    for (const r of rows.slice(1)) put(r[nameIdx]?.trim(), num(r[timeIdx]), num(r[valueIdx]));
  } else {
    // Wide format: header[0] is the entity column, the rest are periods.
    const cols = header.slice(1).map((h) => num(h));
    if (cols.some((c) => !Number.isFinite(c)))
      throw new Error("Could not detect CSV format. Use long format (name,year,value) or wide format (name,2000,2001,...).");
    for (const r of rows.slice(1)) {
      const name = r[0]?.trim();
      cols.forEach((period, i) => put(name, period, num(r[i + 1])));
    }
  }
  if (data.size === 0) throw new Error("No valid data rows found.");
  const sortedPeriods = [...periods].sort((a, b) => a - b);
  if (sortedPeriods.length < 2) throw new Error("Need at least two periods to race between.");

  // Fill gaps: carry the last known value forward, 0 before the first.
  const entities = [...data.entries()].map(([name, byPeriod], i) => {
    let last = 0;
    const values = sortedPeriods.map((p) => {
      if (byPeriod.has(p)) last = byPeriod.get(p);
      return last;
    });
    return { name, values, color: PALETTE[i % PALETTE.length] };
  });
  return { periods: sortedPeriods, entities };
}

function splitRow(line) {
  const out = [];
  let cur = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

function num(s) {
  if (s === undefined || s === null) return NaN;
  return Number(String(s).trim().replace(/[$€£,\s]/g, ""));
}

const smooth = (x) => x * x * (3 - 2 * x);

// Frame state at time t (t in period units, e.g. 2015.5).
// Returns rows sorted by value desc, each with a fractional `slot`
// (interpolated rank position) so bars glide past each other.
export function frameAt(model, t) {
  const { periods, entities } = model;
  const clamped = Math.min(Math.max(t, periods[0]), periods[periods.length - 1]);
  let i = periods.findIndex((p) => p >= clamped);
  if (i <= 0) i = 1;
  const p0 = periods[i - 1], p1 = periods[i];
  const rawFrac = p1 === p0 ? 0 : (clamped - p0) / (p1 - p0);
  const frac = smooth(rawFrac);

  const rankAt = (idx) => {
    const order = entities.map((e, k) => [e.values[idx], k]).sort((a, b) => b[0] - a[0]);
    const ranks = new Array(entities.length);
    order.forEach(([, k], r) => { ranks[k] = r; });
    return ranks;
  };
  const ranks0 = rankAt(i - 1), ranks1 = rankAt(i);

  const rows = entities.map((e, k) => {
    const value = e.values[i - 1] + (e.values[i] - e.values[i - 1]) * frac;
    const slot = ranks0[k] + (ranks1[k] - ranks0[k]) * frac;
    return { name: e.name, color: e.color, value, slot };
  }).sort((a, b) => b.value - a.value);
  const max = Math.max(...rows.map((r) => r.value), 1e-9);
  return { t: clamped, periodLabel: formatPeriod(clamped, periods), rows, max };
}

export function formatPeriod(t, periods) {
  const allYears = periods.every((p) => Number.isInteger(p) && p >= 1000 && p <= 9999);
  return allYears ? String(Math.round(t)) : String(Math.round(t * 100) / 100);
}

export function formatValue(v) {
  const abs = Math.abs(v);
  if (abs >= 1e9) return trim(v / 1e9) + "B";
  if (abs >= 1e6) return trim(v / 1e6) + "M";
  if (abs >= 1e4) return trim(v / 1e3) + "K";
  if (abs >= 100) return String(Math.round(v));
  if (abs >= 1) return trim(v);
  return String(Math.round(v * 100) / 100);
}
const trim = (v) => String(Math.round(v * 10) / 10).replace(/\.0$/, "");

export function stats(model) {
  const { periods, entities } = model;
  const leaders = periods.map((p, i) =>
    entities.reduce((best, e) => (e.values[i] > best.values[i] ? e : best)).name);
  let changes = 0;
  for (let i = 1; i < leaders.length; i++) if (leaders[i] !== leaders[i - 1]) changes++;
  const rankOf = (idx) => {
    const order = [...entities].sort((a, b) => b.values[idx] - a.values[idx]);
    return new Map(order.map((e, r) => [e.name, r + 1]));
  };
  const first = rankOf(0), last = rankOf(periods.length - 1);
  let climber = null;
  for (const e of entities) {
    const gain = first.get(e.name) - last.get(e.name);
    if (!climber || gain > climber.gain) climber = { name: e.name, gain, from: first.get(e.name), to: last.get(e.name) };
  }
  return {
    entities: entities.length,
    periods: periods.length,
    from: periods[0],
    to: periods[periods.length - 1],
    leaderChanges: changes,
    finalLeader: leaders[leaders.length - 1],
    biggestClimber: climber,
  };
}

// Demo datasets. Illustrative numbers, not real statistics — bring your own CSV.
export const SAMPLES = {
  languages: {
    title: "Programming languages (demo data)",
    csv: `name,year,value
JavaScript,2015,62
Python,2015,38
Java,2015,55
PHP,2015,48
C#,2015,34
Ruby,2015,22
Go,2015,8
Rust,2015,3
JavaScript,2018,71
Python,2018,58
Java,2018,52
PHP,2018,41
C#,2018,33
Ruby,2018,16
Go,2018,17
Rust,2018,9
JavaScript,2021,79
Python,2021,74
Java,2021,46
PHP,2021,35
C#,2021,31
Ruby,2021,12
Go,2021,26
Rust,2021,18
JavaScript,2024,84
Python,2024,88
Java,2024,41
PHP,2024,29
C#,2024,30
Ruby,2024,9
Go,2024,34
Rust,2024,27`,
  },
  kingdoms: {
    title: "Kingdoms' gold (demo data)",
    csv: `name,1200,1250,1300,1350,1400
Aurelia,420,510,610,700,760
Bravania,650,600,540,470,430
Corvath,300,380,520,690,880
Dunmore,180,240,300,360,410
Elvaris,520,560,590,575,560
Falkreach,90,150,260,430,800`,
  },
  pets: {
    title: "Pet popularity (demo data)",
    csv: `name,year,value
Cats,2010,45
Dogs,2010,52
Fish,2010,18
Birds,2010,11
Rabbits,2010,7
Hamsters,2010,9
Cats,2015,54
Dogs,2015,55
Fish,2015,15
Birds,2015,10
Rabbits,2015,9
Hamsters,2015,8
Cats,2020,68
Dogs,2020,61
Fish,2020,13
Birds,2020,12
Rabbits,2020,11
Hamsters,2020,7
Cats,2025,79
Dogs,2025,66
Fish,2025,12
Birds,2025,14
Rabbits,2025,13
Hamsters,2025,6`,
  },
};
