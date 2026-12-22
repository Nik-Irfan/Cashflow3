/* Chart: clean SVG line graph. No library needed. */
import { esc } from "./ui.js";

const compactRM = cents => {
  const v = cents / 100;
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  if (abs >= 1000) return sign + "RM" + (abs / 1000).toFixed(abs >= 10000 ? 0 : 1) + "k";
  return sign + "RM" + abs.toFixed(0);
};

/* points: [{ label: "Jan 27", value: cents }] */
export function lineChart(points, color = "var(--cash)") {
  if (!points.length) return `<div class="empty">No data yet.</div>`;
  const W = 640, H = 280, L = 62, R = 22, T = 24, B = 44;
  const values = points.map(p => p.value);
  let min = Math.min(0, ...values), max = Math.max(0, ...values);
  if (min === max) { min -= 10000; max += 10000; }
  const pad = (max - min) * 0.12;
  min -= pad; max += pad;
  const x = i => points.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (points.length - 1);
  const y = v => T + (max - v) * (H - T - B) / (max - min);
  const coords = points.map((p, i) => [x(i), y(p.value)]);
  const line = coords.map(c => c.join(",")).join(" ");
  const area = `${L},${y(0)} ${line} ${x(points.length - 1)},${y(0)}`;
  const grid = [max - pad, 0, min + pad].map(v => `
    <line x1="${L}" y1="${y(v)}" x2="${W - R}" y2="${y(v)}" class="chart-grid"/>
    <text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="chart-label">${compactRM(v)}</text>`).join("");
  const dots = points.map((p, i) => `
    <circle cx="${coords[i][0]}" cy="${coords[i][1]}" r="5" fill="${color}" stroke="var(--surface)" stroke-width="2">
      <title>${esc(p.label)}: ${compactRM(p.value)}</title>
    </circle>
    <text x="${coords[i][0]}" y="${H - 18}" text-anchor="middle" class="chart-label">${esc(p.label)}</text>`).join("");
  return `<svg class="linechart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line graph">
    ${grid}
    ${points.length > 1 ? `<polygon points="${area}" fill="${color}" opacity="0.12"/>
    <polyline points="${line}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
    ${dots}
  </svg>`;
}
