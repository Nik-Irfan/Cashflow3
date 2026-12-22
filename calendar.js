/* Calendar: click month selector.
   Quick jump month/year + see pending items per date. */
import { state, render } from "./state.js";
import { rm } from "./calc.js";
import { esc, monthName, openSheet, closeSheet } from "./ui.js";
import { entryEditor } from "./editors.js";

let selectedKey = state.key;
let selectedDay = 1;
const shortMonths = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const keyOf = (y, m) => `${y}-${String(m).padStart(2, "0")}`;

export function openCalendar() {
  selectedKey = state.key;
  const now = new Date();
  selectedDay = selectedKey === keyOf(now.getFullYear(), now.getMonth() + 1) ? now.getDate() : 1;
  drawCalendar();
}

function drawCalendar() {
  const [year, month] = selectedKey.split("-").map(Number);
  const monthData = state.data.months.find(m => m.monthKey === selectedKey);
  const entries = monthData ? (monthData.entries || []) : [];
  const daysInMonth = new Date(year, month, 0).getDate();
  if (selectedDay > daysInMonth) selectedDay = daysInMonth;
  const firstOffset = (new Date(year, month - 1, 1).getDay() + 6) % 7; /* Monday first */
  const today = new Date();
  const isToday = d => year === today.getFullYear() && month === today.getMonth() + 1 && d === today.getDate();

  const monthChips = shortMonths.map((name, i) => {
    const k = keyOf(year, i + 1);
    const has = state.data.months.some(m => m.monthKey === k && (m.entries || []).length);
    return `<button class="cal-month ${k === selectedKey ? "on" : ""}" data-cal-month="${i + 1}">
      ${name}${has ? `<span class="cal-dot"></span>` : ""}</button>`;
  }).join("");

  let cells = "";
  for (let i = 0; i < firstOffset; i++) cells += `<span></span>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const due = entries.filter(e => e.dueDay === d);
    const pending = due.filter(e => !e.paid).length;
    cells += `<button class="cal-day ${d === selectedDay ? "on" : ""} ${isToday(d) ? "today" : ""}" data-cal-day="${d}">
      <span>${d}</span>
      ${pending ? `<small>${pending} pending</small>` : due.length ? `<small class="done-text">done</small>` : `<small>&nbsp;</small>`}
    </button>`;
  }

  const dayItems = entries.map((e, i) => ({ e, i }))
    .filter(x => x.e.dueDay === selectedDay)
    .sort((a, b) => String(a.e.name).localeCompare(String(b.e.name)));

  openSheet(`
    <div class="cal-head">
      <h3>Calendar</h3>
      <div class="cal-year">
        <button class="iconbtn" id="calPrevYear" aria-label="Previous year">‹</button>
        <b>${year}</b>
        <button class="iconbtn" id="calNextYear" aria-label="Next year">›</button>
      </div>
    </div>
    <div class="cal-months">${monthChips}</div>
    <h4 class="cal-title">${monthName(selectedKey)}</h4>
    <div class="cal-week"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
    <div class="cal-grid">${cells}</div>
    <div class="cal-list">
      <b>${selectedDay} ${shortMonths[month - 1]} ${year}</b>
      ${!monthData ? `<p class="empty">No data for this month yet.<br>Open month to create it from previous month.</p>`
        : dayItems.length ? dayItems.map(({ e, i }) => `
          <button class="row" data-cal-entry="${i}">
            <span class="grow"><span class="name">${esc(e.name)}</span>
            <span class="meta">${esc(e.method)} · ${e.kind} · ${e.paid ? "Paid" : "Pending"}</span></span>
            <span class="rowamount">${rm(e.amountCents)}</span><span class="chev">›</span>
          </button>`).join("")
        : `<p class="empty">No item due this date.</p>`}
    </div>
    <button class="bigbtn" id="calOpen">Open ${monthName(selectedKey)}</button>
    <button class="softbtn" id="cancelSheet">Cancel</button>`);

  document.querySelector("#calPrevYear").onclick = () => { selectedKey = keyOf(year - 1, month); drawCalendar(); };
  document.querySelector("#calNextYear").onclick = () => { selectedKey = keyOf(year + 1, month); drawCalendar(); };
  document.querySelectorAll("[data-cal-month]").forEach(b => b.onclick = () => {
    selectedKey = keyOf(year, Number(b.dataset.calMonth));
    selectedDay = 1;
    drawCalendar();
  });
  document.querySelectorAll("[data-cal-day]").forEach(b => b.onclick = () => {
    selectedDay = Number(b.dataset.calDay);
    drawCalendar();
  });
  document.querySelectorAll("[data-cal-entry]").forEach(b => b.onclick = () => {
    state.key = selectedKey;
    state.view = "month";
    render();
    const m = state.data.months.find(x => x.monthKey === selectedKey);
    entryEditor(m, Number(b.dataset.calEntry));
  });
  document.querySelector("#calOpen").onclick = () => {
    state.key = selectedKey;
    closeSheet();
    render();
  };
  document.querySelector("#cancelSheet").onclick = closeSheet;
}
