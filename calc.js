/* Calc: tick mechanic only. Only ticked items count. */
export const rm = c => "RM" + (c / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function totals(m) {
  const income = (m.incomes || []).reduce((s, i) => s + (Number(i.amountCents) || 0), 0);
  const cashOut = (m.entries || []).filter(e => e.paid && e.kind === "cash").reduce((s, e) => s + (Number(e.amountCents) || 0), 0);
  const credit = (m.entries || []).filter(e => e.paid && e.kind === "credit").reduce((s, e) => s + (Number(e.amountCents) || 0), 0);
  return { income, cashOut, credit, cash: income - cashOut, overall: income - cashOut - credit };
}
export function statusText(t) {
  if (t.cash < 0) return "Cash not enough";
  if (t.overall < 0) return "Can breathe — credit covers the gap";
  return "Can breathe";
}
export function methodTotals(m) {
  const out = {};
  (m.entries || []).filter(e => e.paid).forEach(e => { out[e.method] = (out[e.method] || 0) + (Number(e.amountCents) || 0); });
  return out;
}
