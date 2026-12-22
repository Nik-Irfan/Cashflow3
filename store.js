/* Store: data only, browser localStorage */
export const KEY = "cashflow-survival-v1";
export const emptyData = () => ({
  version: 1,
  app: "cashflow-survival-tracker",
  methods: [
    { name: "Cash", kind: "cash" },
    { name: "Credit", kind: "credit" },
    { name: "Grab", kind: "credit" },
    { name: "Ewallet", kind: "credit" }
  ],
  months: []
});
export function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || emptyData(); }
  catch { return emptyData(); }
}
export function save(data) { localStorage.setItem(KEY, JSON.stringify(data)); }
export const monthKeyOf = (d = new Date()) =>
  d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");

/* New month copies latest earlier month: salary only, items unticked,
   variable items marked "Not updated" until user confirms amount. */
export function ensureMonth(data, key) {
  let m = data.months.find(x => x.monthKey === key);
  if (m) return m;
  const prev = [...data.months].filter(x => x.monthKey < key)
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey))[0];
  if (prev) {
    m = structuredClone(prev);
    m.monthKey = key;
    m.incomes = m.incomes.filter(i => i.kind === "salary");
    if (!m.incomes.length) m.incomes = [{ label: "Salary", kind: "salary", amountCents: 0, incomeDay: 1 }];
    m.entries.forEach(e => { e.paid = false; if (e.behavior === "variable") e.needsUpdate = true; });
  } else {
    m = { monthKey: key, incomes: [{ label: "Salary", kind: "salary", amountCents: 0, incomeDay: 1 }], entries: [] };
  }
  data.months.push(m);
  data.months.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  return m;
}

/* Normalise imported JSON.
   Accepts our format, plus common AI variations:
   items/expenses instead of entries, amount RM instead of amountCents,
   label/title instead of name, duplicate month merged. */
export function normalizeImport(input) {
  let obj = input;
  if (obj && obj.data && (obj.data.months || obj.data.month)) obj = obj.data;
  if (Array.isArray(obj)) obj = { months: obj };
  if (obj && !Array.isArray(obj.months) && obj.month) obj.months = [obj.month];
  if (!obj || !Array.isArray(obj.months) || !obj.months.length) {
    throw new Error("No months in JSON");
  }
  const methods = obj.methods || obj.wallets || obj.paymentMethods;
  obj.methods = Array.isArray(methods) && methods.length ? methods : [
    { name: "Cash", kind: "cash" }, { name: "Credit", kind: "credit" },
    { name: "Grab", kind: "credit" }, { name: "Ewallet", kind: "credit" }
  ];
  const cents = x => {
    if (x.amountCents !== undefined) return Math.round(Number(x.amountCents) || 0);
    const rmAmount = x.amount ?? x.amountRM ?? x.value ?? 0;
    return Math.round((Number(String(rmAmount).replace(/[^0-9.-]/g, "")) || 0) * 100);
  };
  const day = v => {
    const n = parseInt(v, 10);
    return n >= 1 && n <= 31 ? n : null;
  };
  const monthKey = m => {
    const raw = String(m.monthKey || m.month || m.key || m.date || "").trim();
    if (/^\d{4}-\d{2}/.test(raw)) return raw.slice(0, 7);
    const d = new Date(raw);
    return isNaN(d) ? raw : monthKeyOf(d);
  };
  const byMonth = new Map();
  obj.months.forEach(m => {
    const key = monthKey(m);
    if (!/^\d{4}-\d{2}$/.test(key)) return;
    const incomesRaw = m.incomes || m.income || [];
    const entriesRaw = m.entries || m.items || m.expenses || m.transactions || [];
    const incomes = (Array.isArray(incomesRaw) ? incomesRaw : [incomesRaw]).map(i => ({
      label: String(i.label || i.name || i.title || "Income"),
      kind: String(i.kind || i.type || "salary").toLowerCase().includes("add") ? "additional" : "salary",
      amountCents: cents(i),
      incomeDay: day(i.incomeDay ?? i.income_day ?? i.day)
    }));
    const entries = (Array.isArray(entriesRaw) ? entriesRaw : []).map(e => {
      const kindRaw = String(e.kind || e.type || e.category || "").toLowerCase();
      const kind = kindRaw.includes("credit") ? "credit" : "cash";
      return {
        name: String(e.name || e.label || e.title || "Item"),
        kind,
        behavior: String(e.behavior || e.behaviour || "").toLowerCase().includes("fix") ? "fixed" : "variable",
        method: String(e.method || e.wallet || e.paymentMethod || (kind === "credit" ? "Credit" : "Cash")),
        dueDay: day(e.dueDay ?? e.due_day ?? e.day),
        amountCents: cents(e),
        paid: Boolean(e.paid ?? e.isPaid ?? e.ticked ?? false),
        ...(e.needsUpdate ? { needsUpdate: true } : {})
      };
    });
    if (!byMonth.has(key)) byMonth.set(key, { monthKey: key, incomes: [], entries: [] });
    const target = byMonth.get(key);
    /* Merge duplicate month, remove exact duplicates.
       This fixes empty January + full January in same file. */
    const seenIncome = new Set(target.incomes.map(x => JSON.stringify(x)));
    incomes.forEach(x => { if (!seenIncome.has(JSON.stringify(x))) target.incomes.push(x); });
    const seenEntry = new Set(target.entries.map(x => JSON.stringify(x)));
    entries.forEach(x => { if (!seenEntry.has(JSON.stringify(x))) target.entries.push(x); });
  });
  obj.months = [...byMonth.values()].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  /* Remove empty Salary RM0 if real salary exists in same month */
  obj.months.forEach(m => {
    if (m.incomes.some(i => i.kind === "salary" && i.amountCents > 0)) {
      m.incomes = m.incomes.filter(i => !(i.kind === "salary" && i.amountCents === 0));
    }
  });
  if (!obj.months.length) throw new Error("No valid monthKey in JSON");
  obj.version = 1;
  obj.app = "cashflow-survival-tracker";
  return obj;
}
