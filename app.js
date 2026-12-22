/* App: main layout, hero summary, month navigation, bottom nav.
   Month/Timeline/Trend/Settings screens are in views.js.
   Editors are in editors.js. Calculation is in calc.js. */
import { state, setRender } from "./state.js";
import { ensureMonth, save, monthKeyOf } from "./store.js";
import { rm, totals, statusText } from "./calc.js";
import { icons, monthName, animateNumbers } from "./ui.js";
import { viewMonth, viewTimeline, viewTrend, viewSettings } from "./views.js";
import { openCalendar } from "./calendar.js";

const app = document.querySelector("#app");

function render() {
  const m = ensureMonth(state.data, state.key);
  const t = totals(m);
  save(state.data);
  app.innerHTML = `
  <main class="wrap">
    <header class="header">
    <div class="top">
      <div><h1>Cashflow Survival</h1><p>Tick only what already paid</p></div>
    </div>
    <div class="monthbar">
      <button class="iconbtn" id="prev" aria-label="Previous month">‹</button>
      <button class="monthpick" id="monthPick" aria-label="Open calendar">${monthName(state.key)}<span>⌄</span></button>
      <button class="iconbtn" id="next" aria-label="Next month">›</button>
    </div>
    </header>

    <div class="layout">
    <aside class="summary">
    <section class="hero">
      <div class="label"><span class="dot" style="background:var(--bright)"></span>Cash I have</div>
      <div class="big ${t.cash < 0 ? "neg" : ""}" data-cents="${t.cash}">${rm(t.cash)}</div>
      <div class="sub">Spent ${rm(t.cashOut)} of ${rm(t.income)} income</div>
      <span class="status">${statusText(t)}</span>
    </section>

    <div class="grid2">
      <div class="card">
        <div class="label" style="color:var(--muted)"><span class="dot" style="background:var(--credit)"></span>Credit used</div>
        <div class="amount" data-cents="${t.credit}">${rm(t.credit)}</div>
        <div class="note">Ticked credit items</div>
      </div>
      <div class="card">
        <div class="label" style="color:var(--muted)"><span class="dot" style="background:var(--cash)"></span>Overall</div>
        <div class="amount ${t.overall < 0 ? "neg" : ""}" data-cents="${t.overall}">${rm(t.overall)}</div>
        <div class="note">Cash minus credit</div>
      </div>
    </div>
    </aside>

    <div id="content"></div>
    </div>
  </main>
  <nav>${[["month","Month"],["timeline","Timeline"],["trend","Analytics"],["settings","Settings"]].map(([v,label]) =>
    `<button data-view="${v}" class="${state.view === v ? "on" : ""}">${icons[v]}${label}</button>`).join("")}
  </nav>`;

  document.querySelector("#prev").onclick = () => shiftMonth(-1);
  document.querySelector("#next").onclick = () => shiftMonth(1);
  document.querySelector("#monthPick").onclick = openCalendar;
  document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { state.view = b.dataset.view; render(); });
  ({ month: viewMonth, timeline: viewTimeline, trend: viewTrend, settings: viewSettings })[state.view](m, t);
  animateNumbers();
}
function shiftMonth(n) {
  const [y, mo] = state.key.split("-").map(Number);
  state.key = monthKeyOf(new Date(y, mo - 1 + n, 1));
  render();
}

setRender(render);
render();
