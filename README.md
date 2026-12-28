# ChartRace

**A CSV in, a bar chart race out.** One HTML file, no build step, no upload —
paste your data, press play, export the video.

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![No dependencies](https://img.shields.io/badge/dependencies-0-blue)
![Agent skill included](https://img.shields.io/badge/agent-skill%20included-purple)

Ships with an agent skill, so Claude Code / Codex / Cursor can turn a dataset
into a race, render preview frames to check the story, and hand you the CSV
ready to play.

**▶ [Try the live demo](https://lordsutan.github.io/chartrace/)** — press play, or paste your own CSV.

## Quick start

Open `index.html` in any browser. Pick a sample, or paste your own CSV:

```csv
name,year,value
Cats,2020,68
Dogs,2020,61
Cats,2025,79
Dogs,2025,66
```

Wide format works too — one row per entity, one column per period:

```csv
name,2020,2025
Cats,68,79
Dogs,61,66
```

Then set a title and unit, choose 16:9 / 9:16 / 1:1, and **Export WebM**.

## Features

- Long and wide CSV, quoted names, flexible headers (`entity/date/count` etc.)
- Bars glide past each other — rank positions interpolate, not just values
- Missing values carry the last known value forward
- Paper and midnight themes, top 5–15 bars, adjustable speed
- Scrub the timeline, export a PNG frame, or record the full race to WebM
- Everything runs locally; your data never leaves the browser

## CLI

Zero-dependency Node (≥ 18) tools for checking data before you animate it:

```bash
node tools/chartrace.mjs validate data.csv
node tools/chartrace.mjs stats data.csv
node tools/chartrace.mjs frame data.csv --at 2018.5 --out frame.svg --title "My race"
```

`stats` reports leader changes and the biggest climber — a quick way to tell
whether a dataset actually has a story. `frame` renders an SVG still that
matches the player's layout exactly, because both share `tools/race.mjs` and
`tools/frame.mjs` (the player inlines them via `tools/build-player.mjs`).

## Agent skill

`skills/chartrace/SKILL.md` teaches an agent the CSV formats, how to validate
and preview with the CLI, and how to shape a dataset into a race worth
watching (enough periods, a lead that actually changes hands).

## Honest limitations

- WebM export records in real time (the race plays once while recording).
  No transparent-alpha export yet.
- Sample datasets are illustrative demo numbers, not real statistics.
- Values interpolate linearly with smoothstep easing between periods; if your
  data has sharp events, add a period at the event.

## License

MIT
