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
    m = JSON.parse(JSON.stringify(prev));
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
