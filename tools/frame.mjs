// ChartRace layout: frame state -> positioned bars.
// Shared by the canvas player and the CLI SVG renderer, so a preview frame
// from the terminal matches the exported video.
import { formatValue } from "./race.mjs";

export const THEMES = {
  paper: { bg: "#f6f1e7", ink: "#23201b", muted: "#8a8172", grid: "#ddd3bf" },
  midnight: { bg: "#141a26", ink: "#eef1f6", muted: "#8d99ae", grid: "#2a3448" },
};

export function layout(frame, opts = {}) {
  const W = opts.width ?? 1280, H = opts.height ?? 720;
  const topN = opts.topN ?? 10;
  const title = opts.title ?? "";
  const unit = opts.unit ?? "";
  const theme = THEMES[opts.theme] ?? THEMES.paper;

  const padX = Math.round(W * 0.045);
  const titleH = Math.round(H * 0.13);
  const labelW = Math.round(W * 0.17);
  const barX = padX + labelW;
  const barMaxW = W - barX - padX - Math.round(W * 0.09);
  const rowsH = H - titleH - Math.round(H * 0.06);
  const rowH = rowsH / topN;
  const barH = Math.max(6, rowH * 0.68);

  const bars = frame.rows
    .filter((r) => r.slot < topN - 0.15)
    .map((r) => {
      const w = Math.max(2, (r.value / frame.max) * barMaxW);
      const y = titleH + r.slot * rowH + (rowH - barH) / 2;
      return {
        name: r.name, color: r.color,
        x: barX, y, w, h: barH,
        labelX: barX - 12, labelY: y + barH / 2,
        valueText: formatValue(r.value) + unit,
        valueX: barX + w + 12, valueY: y + barH / 2,
        fontSize: Math.min(30, Math.max(13, barH * 0.52)),
      };
    });

  // Axis ticks at 0 / 25 / 50 / 75 / 100% of the current max.
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    x: barX + f * barMaxW,
    text: formatValue(frame.max * f) + unit,
  }));

  return {
    W, H, theme, title, periodLabel: frame.periodLabel,
    titleX: padX, titleY: Math.round(H * 0.075),
    titleSize: Math.round(Math.min(44, W * 0.034)),
    periodX: W - padX, periodY: H - Math.round(H * 0.05),
    periodSize: Math.round(Math.min(96, H * 0.13)),
    bars, ticks,
    gridTop: titleH, gridBottom: titleH + rowsH,
    tickY: titleH + rowsH + Math.round(H * 0.035),
    tickSize: Math.max(11, Math.round(W * 0.011)),
  };
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function toSVG(L) {
  const t = L.theme;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" font-family="system-ui, sans-serif">`,
    `<rect width="${L.W}" height="${L.H}" fill="${t.bg}"/>`,
    `<text x="${L.titleX}" y="${L.titleY}" font-size="${L.titleSize}" font-weight="700" fill="${t.ink}">${esc(L.title)}</text>`,
  ];
  for (const tick of L.ticks) {
    parts.push(`<line x1="${tick.x}" y1="${L.gridTop}" x2="${tick.x}" y2="${L.gridBottom}" stroke="${t.grid}" stroke-width="1"/>`);
    parts.push(`<text x="${tick.x}" y="${L.tickY}" font-size="${L.tickSize}" fill="${t.muted}" text-anchor="middle">${esc(tick.text)}</text>`);
  }
  for (const b of L.bars) {
    parts.push(`<rect x="${b.x}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" rx="4" fill="${b.color}"/>`);
    parts.push(`<text x="${b.labelX}" y="${b.labelY.toFixed(1)}" font-size="${b.fontSize}" font-weight="600" fill="${t.ink}" text-anchor="end" dominant-baseline="middle">${esc(b.name)}</text>`);
    parts.push(`<text x="${b.valueX.toFixed(1)}" y="${b.valueY.toFixed(1)}" font-size="${b.fontSize}" fill="${t.muted}" dominant-baseline="middle">${esc(b.valueText)}</text>`);
  }
  parts.push(`<text x="${L.periodX}" y="${L.periodY}" font-size="${L.periodSize}" font-weight="800" fill="${t.grid}" text-anchor="end">${esc(L.periodLabel)}</text>`);
  parts.push("</svg>");
  return parts.join("\n");
}
