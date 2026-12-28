---
name: chartrace
description: Turn a CSV time series into an animated bar chart race with ChartRace. Use when the user wants a bar chart race video, an animated ranking over time, or a preview frame (SVG) of rankings at a given date. Validates data and checks the story (leader changes, biggest climber) before animating.
---

# ChartRace

ChartRace turns a CSV into an animated bar chart race in one HTML file
(`index.html`, no build, no upload) with WebM export, plus a zero-dependency
Node CLI for validation and SVG preview frames.

## Workflow

1. **Shape the data.** Two CSV formats are accepted:
   - Long: `name,year,value` (headers also accept entity/date/count variants)
   - Wide: `name,2000,2001,2002` — one row per entity
   Aim for 6–15 entities and at least 4 periods. Missing values carry the
   last known value forward, so sparse data is fine.
2. **Validate and check the story:**
   ```bash
   node tools/chartrace.mjs validate data.csv
   node tools/chartrace.mjs stats data.csv
   ```
   If `leaderChanges` is 0 and the biggest climber gained ≤1 place, the race
   will feel flat — say so, and suggest a different slice (more years, a
   narrower category, per-capita values) instead of animating anyway.
3. **Preview frames** before committing to video:
   ```bash
   node tools/chartrace.mjs frame data.csv --at 2018.5 --out frame.svg --title "Title" --unit "%"
   ```
   Render the start, a mid-race crossing, and the end. The SVG layout matches
   the player exactly.
4. **Hand off for video:** give the user the CSV plus the title/unit/top-N/
   format settings to paste into `index.html`, or open the player for them.
   Export records WebM in real time; 9:16 suits Shorts/Reels/TikTok.

## Recipes

- **Channel/creator race:** subscribers per year, unit `M`, top 10, 16:9.
- **Country stats:** wide format straight from a spreadsheet export; check
  whether absolute or per-capita tells the better story with `stats`.
- **Product/category race:** market share with unit `%`; add a period at any
  launch that caused a jump so interpolation doesn't smear it.

## Notes

- Colors are assigned in CSV order and stay fixed; order rows by final rank
  if the user wants the winner in the first palette color.
- Never invent data. If numbers are estimates or demo data, label the title
  as such (the built-in samples do).
- Values format compactly (1.3M, 42K); the unit suffix is appended as-is.
