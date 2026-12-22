/* UI helpers: icons, toast, animated numbers, bottom sheet */
export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const monthName = k => new Date(k + "-02T00:00:00").toLocaleDateString("en-MY", { month: "long", year: "numeric" });
export const icons = {
  month: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  timeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v18"/><circle cx="12" cy="7" r="2.4" fill="currentColor" stroke="none"/><circle cx="12" cy="16" r="2.4" fill="currentColor" stroke="none"/></svg>',
  trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>'
};
export function toast(msg) {
  document.querySelector("#toastRoot").innerHTML = `<div class="toast">${esc(msg)}</div>`;
  setTimeout(() => document.querySelector("#toastRoot").innerHTML = "", 2200);
}
export function animateNumbers() {
  document.querySelectorAll("[data-cents]").forEach(el => {
    const to = Number(el.dataset.cents), from = Number(el.dataset.from || 0), start = performance.now();
    function step(t) {
      const p = Math.min(1, (t - start) / 480);
      const v = from + (to - from) * (1 - Math.pow(1 - p, 3));
      el.textContent = rm(Math.round(v));
      if (p < 1) requestAnimationFrame(step); else el.dataset.from = to;
    }
    requestAnimationFrame(step);
  });
}
export function openSheet(html) {
  document.querySelector("#sheetRoot").innerHTML =
    `<div class="overlay" id="overlay"><div class="sheet"><div class="handle"></div>${html}</div></div>`;
  document.querySelector("#overlay").onclick = e => { if (e.target.id === "overlay") closeSheet(); };
}
export function closeSheet() { document.querySelector("#sheetRoot").innerHTML = ""; }
export function segHTML(name, options, value) {
  return `<div class="seg" data-seg="${name}">${options.map(o =>
    `<button type="button" data-val="${o}" class="${o === value ? "on " + o : ""}">${o[0].toUpperCase() + o.slice(1)}</button>`).join("")}</div>`;
}
export function wireSegs(state) {
  document.querySelectorAll("[data-seg]").forEach(seg => {
    seg.querySelectorAll("button").forEach(b => b.onclick = () => {
      state[seg.dataset.seg] = b.dataset.val;
      seg.querySelectorAll("button").forEach(x => x.className = x === b ? "on " + x.dataset.val : "");
    });
  });
}
export const centsFromInput = id => Math.round((parseFloat(document.querySelector(id).value) || 0) * 100);
export const dayFromInput = id => {
  const v = parseInt(document.querySelector(id).value, 10);
  return v >= 1 && v <= 31 ? v : null;
};
