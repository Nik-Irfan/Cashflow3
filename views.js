/* Views: Month, Timeline, Trend, Settings screens */
import { state, render } from "./state.js";
import { save, normalizeImport } from "./store.js";
import { rm, totals, methodTotals } from "./calc.js";
import { aiInstruction, template, download } from "./template.js";
import { esc, icons, monthName, toast } from "./ui.js";
import { entryEditor, incomeEditor, methodEditor } from "./editors.js";
import { APP_VERSION } from "./version.js";

export function viewMonth(m) {
  const sorted = (m.entries || []).map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.dueDay || 99) - (b.e.dueDay || 99) || String(a.e.name || "").localeCompare(String(b.e.name || "")));
  const wallets = methodTotals(m);
  document.querySelector("#content").innerHTML = `
    <div class="monthgrid">
    <section class="block income-block">
      <div class="blockhead"><h2>Income</h2><span>Tap to edit</span></div>
      <div class="panel">
        ${(m.incomes || []).map((inc, i) => `
          <button class="row" data-income="${i}">
            <span class="grow"><span class="name">${esc(inc.label)}</span>
            <span class="meta">Day ${inc.incomeDay || "-"} · ${inc.kind}</span></span>
            <span class="rowamount">${rm(inc.amountCents)}</span><span class="chev">›</span>
          </button>`).join("")}
      </div>
      <button class="softbtn" id="addIncome">+ Add income</button>
    </section>

    <section class="block items-block">
      <div class="blockhead"><h2>Items</h2><span>By due date · tick when paid</span></div>
      <div class="panel">
        ${sorted.length ? sorted.map(({ e, i }) => `
          <div class="row ${e.paid ? "done" : ""}">
            <button class="tick ${e.paid ? "on" : ""}" data-tick="${i}" aria-label="Tick ${esc(e.name)}">${icons.check}</button>
            <button class="grow" data-entry="${i}" style="text-align:left;padding:0">
              <span class="name">${esc(e.name)}</span>
              <span class="meta">
                <span class="pilltag ${e.kind}">${e.kind}</span>
                <span>Due ${e.dueDay || "-"}</span><span>${esc(e.method)}</span><span>${e.behavior}</span>
                ${e.needsUpdate ? '<span class="pilltag warn">Not updated</span>' : ""}
              </span>
            </button>
            <span class="rowamount">${rm(e.amountCents)}</span>
          </div>`).join("")
        : `<div class="empty">Empty month.<br>Add item below, or import JSON in Settings.</div>`}
      </div>
      <button class="bigbtn" id="addEntry">+ Add item</button>
    </section>

    <section class="block wallet-block">
      <div class="blockhead"><h2>Wallet summary</h2><span>Ticked only</span></div>
      <div class="panel">
        ${Object.keys(wallets).length ? Object.entries(wallets).map(([name, v]) => {
          const method = state.data.methods.find(x => x.name === name);
          return `<div class="row">
            <span class="dot" style="background:${method && method.kind === "credit" ? "var(--credit)" : "var(--cash)"}"></span>
            <span class="grow"><span class="name">${esc(name)}</span>
            <span class="meta">${method && method.kind === "credit" ? "Credit used" : "Cash paid / top up"}</span></span>
            <span class="rowamount">${rm(v)}</span></div>`;
        }).join("") : `<div class="empty">Tick an item to see wallet total.</div>`}
      </div>
    </section>
    </div>`;

  document.querySelectorAll("[data-tick]").forEach(b => b.onclick = () => {
    const e = m.entries[Number(b.dataset.tick)];
    e.paid = !e.paid; render();
  });
  document.querySelectorAll("[data-entry]").forEach(b => b.onclick = () => entryEditor(m, Number(b.dataset.entry)));
  document.querySelectorAll("[data-income]").forEach(b => b.onclick = () => incomeEditor(m, Number(b.dataset.income)));
  document.querySelector("#addEntry").onclick = () => entryEditor(m, null);
  document.querySelector("#addIncome").onclick = () => incomeEditor(m, null);
}

/* ---------- Timeline view ---------- */
export function viewTimeline(m) {
  const events = [
    ...(m.incomes || []).map(i => ({ day: i.incomeDay || 1, label: i.label, amount: i.amountCents, type: "income", paid: true })),
    ...(m.entries || []).map(e => ({ day: e.dueDay || 99, label: e.name, amount: e.amountCents, type: e.kind, paid: e.paid, method: e.method }))
  ].sort((a, b) => a.day - b.day);
  let cash = 0, credit = 0;
  document.querySelector("#content").innerHTML = `
    <section class="block timeline-block">
      <div class="blockhead"><h2>Timeline</h2><span>Running balance, ticked only</span></div>
      <div class="panel">
      ${events.length ? events.map(e => {
        if (e.type === "income") cash += e.amount;
        else if (e.paid && e.type === "cash") cash -= e.amount;
        else if (e.paid && e.type === "credit") credit += e.amount;
        return `<div class="row" style="${e.paid ? "" : "opacity:.45"}">
          <span class="daybadge">Day<br>${e.day === 99 ? "-" : e.day}</span>
          <span class="grow"><span class="name">${esc(e.label)}</span>
          <span class="meta">${e.type === "income" ? "Income +" + rm(e.amount) : esc(e.method || "") + " · " + rm(e.amount) + (e.paid ? "" : " · Not paid yet")}</span></span>
          <span class="running">Cash ${rm(cash)}<br>Credit ${rm(credit)}<br>Overall ${rm(cash - credit)}</span>
        </div>`;
      }).join("") : `<div class="empty">No record for ${monthName(state.key)}.</div>`}
      </div>
    </section>`;
}

/* ---------- Trend view ---------- */
export function viewTrend() {
  const rows = state.data.months.map(m => ({ key: m.monthKey, ...totals(m) }));
  const max = Math.max(1, ...rows.map(r => Math.abs(r[state.trendMetric])));
  const color = state.trendMetric === "credit" ? "var(--credit)" : "var(--cash)";
  document.querySelector("#content").innerHTML = `
    <section class="block">
      <div class="blockhead"><h2>Trend</h2><span>Tap month to open</span></div>
      <div class="seg" style="margin-bottom:12px;grid-template-columns:1fr 1fr 1fr">
        ${["cash", "credit", "overall"].map(k =>
          `<button data-metric="${k}" class="${state.trendMetric === k ? "on" : ""}">${k[0].toUpperCase() + k.slice(1)}</button>`).join("")}
      </div>
      <div class="panel trend-panel">
      ${rows.map(r => `
        <button class="row" data-month="${r.key}" style="display:block">
          <span style="display:flex;justify-content:space-between;align-items:center">
            <span class="name">${monthName(r.key)}</span>
            <span class="rowamount ${r[state.trendMetric] < 0 ? "neg" : ""}" style="${r[state.trendMetric] < 0 ? "color:var(--danger)" : ""}">${rm(r[state.trendMetric])}</span>
          </span>
          <span class="barwrap" style="display:block"><span class="bar" style="display:block;width:${Math.abs(r[state.trendMetric]) / max * 100}%;background:${r[state.trendMetric] < 0 ? "var(--danger)" : color}"></span></span>
          <span class="meta">Cash ${rm(r.cash)} · Credit ${rm(r.credit)} · Overall ${rm(r.overall)}</span>
        </button>`).join("")}
      </div>
    </section>`;
  document.querySelectorAll("[data-metric]").forEach(b => b.onclick = () => { state.trendMetric = b.dataset.metric; render(); });
  document.querySelectorAll("[data-month]").forEach(b => b.onclick = () => { state.key = b.dataset.month; state.view = "month"; render(); });
}

/* ---------- Settings view ---------- */
export function viewSettings() {
  const totalItems = state.data.months.reduce((s, m) => s + (m.entries || []).length, 0);
  const current = state.data.months.find(m => m.monthKey === state.key);
  const currentItems = current ? (current.entries || []).length : 0;
  const dataOpen = localStorage.getItem("cashflow-data-open") !== "0";
  document.querySelector("#content").innerHTML = `
    <div class="settingsgrid">

    <section class="block">
      <div class="blockhead"><h2>Methods / wallets</h2><span>Tap to edit</span></div>
      <div class="panel">
        ${state.data.methods.map((md, i) => `
          <button class="row" data-method="${i}">
            <span class="dot" style="background:${md.kind === "credit" ? "var(--credit)" : "var(--cash)"}"></span>
            <span class="grow"><span class="name">${esc(md.name)}</span><span class="meta">${md.kind}</span></span>
            <span class="chev">›</span>
          </button>`).join("")}
      </div>
      <button class="softbtn" id="addMethod">+ Add method</button>
    </section>

    <section class="block">
      <details class="accordion" id="dataAccordion" ${dataOpen ? "open" : ""}>
        <summary>
          <span class="grow"><b>Data Management</b>
          <small>Import, export, backup, AI template</small></span>
          <span class="accordion-chev">›</span>
        </summary>
        <div class="panel accordion-body">
          <div class="setrow"><span class="grow"><b>Current data</b>
            <p>${state.data.months.length} month(s) · ${totalItems} item(s) total · ${monthName(state.key)}: ${currentItems} item(s)</p></span></div>
          <button class="setrow" id="exportAll"><span class="grow"><b>Export everything</b><p>Download all months as JSON backup.</p></span><span class="chev">›</span></button>
          <button class="setrow" id="exportYear"><span class="grow"><b>Export this year</b><p>Only ${state.key.slice(0, 4)} months.</p></span><span class="chev">›</span></button>
          <div class="setrow"><span class="grow"><b>Export date range</b><p>Choose start and end month.</p>
            <span class="two" style="margin-top:10px">
              <input type="month" id="rangeFrom" value="${state.key}" style="padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--surface2)">
              <input type="month" id="rangeTo" value="${state.key}" style="padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--surface2)">
            </span></span></div>
          <button class="setrow" id="exportRange"><span class="grow"><b>Download range</b></span><span class="chev">›</span></button>
          <label class="setrow" style="cursor:pointer"><span class="grow"><b>Import JSON</b><p>Restore backup or AI-made JSON. This replaces current data.</p></span><span class="chev">›</span>
            <input type="file" id="importFile" accept="*/*" hidden></label>
          <button class="setrow" id="dlTemplate"><span class="grow"><b>Download JSON template</b><p>Give this file to AI with your data.</p></span><span class="chev">›</span></button>
          <button class="setrow" id="copyAi"><span class="grow"><b>Copy AI instruction</b><p>Paste instruction + template + your data to AI.</p></span><span class="chev">›</span></button>
          <p class="empty">Clear browser data can delete this app data.<br>Export backup regularly.</p>
        </div>
      </details>
    </section>

    <p class="version">Cashflow Survival Tracker · Release ${APP_VERSION}</p>
    </div>`;

  document.querySelector("#dataAccordion").addEventListener("toggle", e => {
    localStorage.setItem("cashflow-data-open", e.target.open ? "1" : "0");
  });
  const stamp = () => new Date().toISOString();
  document.querySelector("#exportAll").onclick = () => download("cashflow-export.json", { ...state.data, exportedAt: stamp() });
  document.querySelector("#exportYear").onclick = () => {
    const y = state.key.slice(0, 4);
    download(`cashflow-${y}.json`, { ...state.data, months: state.data.months.filter(m => m.monthKey.startsWith(y)), exportedAt: stamp() });
  };
  document.querySelector("#exportRange").onclick = () => {
    const from = document.querySelector("#rangeFrom").value, to = document.querySelector("#rangeTo").value;
    download("cashflow-range.json", { ...state.data, months: state.data.months.filter(m => m.monthKey >= from && m.monthKey <= to), exportedAt: stamp() });
  };
  document.querySelector("#importFile").onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = (await file.text()).replace(/^\uFEFF/, "").trim();
      const obj = normalizeImport(JSON.parse(text));
      state.data = obj;
      /* Open imported month with items.
         If current month in file is empty but another month has items, jump there. */
      const withItems = obj.months.filter(m => m.entries.length);
      const currentMonth = obj.months.find(m => m.monthKey === state.key);
      if (!currentMonth || (!currentMonth.entries.length && withItems.length)) {
        state.key = (withItems[withItems.length - 1] || obj.months[obj.months.length - 1]).monthKey;
      }
      save(state.data);
      state.view = "month";
      render();
      const selected = obj.months.find(m => m.monthKey === state.key);
      const count = selected ? selected.entries.length : 0;
      toast(count
        ? `Import done: ${monthName(state.key)}, ${count} items`
        : `Imported ${monthName(state.key)}, but 0 items found`);
    } catch (err) {
      console.error(err);
      toast("Import failed: not valid JSON");
    } finally {
      e.target.value = "";
    }
  };
  document.querySelector("#dlTemplate").onclick = () => download("cashflow-template.json", template);
  document.querySelector("#copyAi").onclick = async () => {
    try { await navigator.clipboard.writeText(aiInstruction); toast("Instruction copied"); }
    catch { toast("Copy failed"); }
  };
  document.querySelectorAll("[data-method]").forEach(b => b.onclick = () => methodEditor(Number(b.dataset.method)));
  document.querySelector("#addMethod").onclick = () => methodEditor(null);
}
