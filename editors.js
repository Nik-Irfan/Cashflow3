/* Editors: bottom sheet forms for item, income, method */
import { state, render } from "./state.js";
import { esc, openSheet, closeSheet, segHTML, wireSegs, centsFromInput, dayFromInput, toast } from "./ui.js";

export function entryEditor(m, index) {
  const e = index === null
    ? { name: "", kind: "cash", behavior: "variable", method: "Cash", dueDay: 1, amountCents: 0, paid: false }
    : { ...m.entries[index] };
  const state = { kind: e.kind, behavior: e.behavior };
  openSheet(`
    <h3>${index === null ? "Add item" : "Edit item"}</h3>
    <div class="field"><label>Name</label><input id="fName" value="${esc(e.name)}" placeholder="Example: Mortgage"></div>
    <div class="field"><label>Amount RM</label><input id="fAmount" type="number" inputmode="decimal" step="0.01" min="0" value="${e.amountCents / 100 || ""}" placeholder="0.00"></div>
    <div class="field"><label>Paid by</label>${segHTML("kind", ["cash", "credit"], e.kind)}</div>
    <div class="two">
      <div class="field"><label>Method / wallet</label>
        <select id="fMethod">${state.data.methods.map(md =>
          `<option ${md.name === e.method ? "selected" : ""}>${esc(md.name)}</option>`).join("")}</select></div>
      <div class="field"><label>Due day</label><input id="fDue" type="number" inputmode="numeric" min="1" max="31" value="${e.dueDay || ""}" placeholder="1-31"></div>
    </div>
    <div class="field"><label>Amount type</label>${segHTML("behavior", ["fixed", "variable"], e.behavior)}</div>
    ${e.needsUpdate ? `<button class="softbtn" id="confirmSame">Same amount this month, confirm</button>` : ""}
    <button class="bigbtn" id="saveEntry">Save</button>
    ${index !== null ? `<button class="softbtn dangerbtn" id="deleteEntry">Delete item</button>` : ""}
    <button class="softbtn" id="cancelSheet">Cancel</button>`);
  wireSegs(state);
  document.querySelector("#fMethod").onchange = ev => {
    const md = state.data.methods.find(x => x.name === ev.target.value);
    if (md) {
      state.kind = md.kind;
      document.querySelectorAll('[data-seg="kind"] button').forEach(x =>
        x.className = x.dataset.val === md.kind ? "on " + x.dataset.val : "");
    }
  };
  const confirmBtn = document.querySelector("#confirmSame");
  if (confirmBtn) confirmBtn.onclick = () => {
    m.entries[index].needsUpdate = false;
    m.entries[index].updatedAt = new Date().toISOString();
    closeSheet(); render(); toast("Confirmed");
  };
  document.querySelector("#saveEntry").onclick = () => {
    const name = document.querySelector("#fName").value.trim();
    if (!name) { toast("Put item name"); return; }
    Object.assign(e, {
      name, kind: state.kind, behavior: state.behavior,
      method: document.querySelector("#fMethod").value,
      dueDay: dayFromInput("#fDue"),
      amountCents: centsFromInput("#fAmount"),
      needsUpdate: false, updatedAt: new Date().toISOString()
    });
    if (index === null) m.entries.push(e); else m.entries[index] = e;
    closeSheet(); render(); toast("Saved");
  };
  const del = document.querySelector("#deleteEntry");
  if (del) del.onclick = () => { m.entries.splice(index, 1); closeSheet(); render(); toast("Deleted"); };
  document.querySelector("#cancelSheet").onclick = closeSheet;
}

/* ---------- Income editor ---------- */
export function incomeEditor(m, index) {
  const inc = index === null
    ? { label: "", kind: "additional", amountCents: 0, incomeDay: 1 }
    : { ...m.incomes[index] };
  const state = { kind: inc.kind };
  openSheet(`
    <h3>${index === null ? "Add income" : "Edit income"}</h3>
    <div class="field"><label>Label</label><input id="fLabel" value="${esc(inc.label)}" placeholder="Example: Salary"></div>
    <div class="field"><label>Amount RM</label><input id="fAmount" type="number" inputmode="decimal" step="0.01" min="0" value="${inc.amountCents / 100 || ""}" placeholder="0.00"></div>
    <div class="two">
      <div class="field"><label>Income day</label><input id="fDay" type="number" inputmode="numeric" min="1" max="31" value="${inc.incomeDay || ""}"></div>
      <div class="field"><label>Type</label>${segHTML("kind", ["salary", "additional"], inc.kind)}</div>
    </div>
    <button class="bigbtn" id="saveIncome">Save</button>
    ${index !== null ? `<button class="softbtn dangerbtn" id="deleteIncome">Delete income</button>` : ""}
    <button class="softbtn" id="cancelSheet">Cancel</button>`);
  wireSegs(state);
  document.querySelector("#saveIncome").onclick = () => {
    const label = document.querySelector("#fLabel").value.trim();
    if (!label) { toast("Put label"); return; }
    Object.assign(inc, {
      label, kind: state.kind,
      amountCents: centsFromInput("#fAmount"),
      incomeDay: dayFromInput("#fDay") || 1
    });
    if (index === null) m.incomes.push(inc); else m.incomes[index] = inc;
    closeSheet(); render(); toast("Saved");
  };
  const del = document.querySelector("#deleteIncome");
  if (del) del.onclick = () => { m.incomes.splice(index, 1); closeSheet(); render(); toast("Deleted"); };
  document.querySelector("#cancelSheet").onclick = closeSheet;
}

/* ---------- Method editor ---------- */
export function methodEditor(index) {
  const md = index === null ? { name: "", kind: "credit" } : { ...state.data.methods[index] };
  const state = { kind: md.kind };
  openSheet(`
    <h3>${index === null ? "Add method" : "Edit method"}</h3>
    <div class="field"><label>Name</label><input id="fName" value="${esc(md.name)}" placeholder="Example: Grab"></div>
    <div class="field"><label>Type</label>${segHTML("kind", ["cash", "credit"], md.kind)}</div>
    <button class="bigbtn" id="saveMethod">Save</button>
    ${index !== null ? `<button class="softbtn dangerbtn" id="deleteMethod">Delete method</button>` : ""}
    <button class="softbtn" id="cancelSheet">Cancel</button>`);
  wireSegs(state);
  document.querySelector("#saveMethod").onclick = () => {
    const name = document.querySelector("#fName").value.trim();
    if (!name) { toast("Put name"); return; }
    if (index === null) {
      state.data.methods.push({ name, kind: state.kind });
    } else {
      const old = state.data.methods[index].name;
      state.data.methods[index] = { name, kind: state.kind };
      /* Rename everywhere + items follow method kind */
      state.data.months.forEach(mo => mo.entries.forEach(e => {
        if (e.method === old) { e.method = name; e.kind = state.kind; }
      }));
    }
    closeSheet(); render(); toast("Saved");
  };
  const del = document.querySelector("#deleteMethod");
  if (del) del.onclick = () => {
    const old = state.data.methods[index];
    state.data.methods.splice(index, 1);
    state.data.months.forEach(mo => mo.entries.forEach(e => {
      if (e.method === old.name) e.method = old.kind === "credit" ? "Credit" : "Cash";
    }));
    closeSheet(); render(); toast("Deleted");
  };
  document.querySelector("#cancelSheet").onclick = closeSheet;
}

