/* JSON template + AI instruction */
export const aiInstruction = `Convert my data into the attached JSON template format. Output valid JSON only, no explanation. Keep version 1 and same field names. monthKey format YYYY-MM. Convert RM amount to amountCents, example RM587.41 = 58741. Entry kind is cash or credit. Behavior is fixed or variable. Income kind is salary or additional. dueDay and incomeDay are day number 1-31, or null if unknown. paid is false unless I say already paid. Do not invent items, amounts, or dates. If amount is blank, use 0.`;
export const template = {
  version: 1, app: "cashflow-survival-tracker", exportedAt: "2027-01-01T00:00:00.000Z",
  methods: [
    { name: "Cash", kind: "cash" }, { name: "Credit", kind: "credit" },
    { name: "Grab", kind: "credit" }, { name: "Ewallet", kind: "credit" }
  ],
  months: [{
    monthKey: "2027-01",
    incomes: [{ label: "Salary", kind: "salary", amountCents: 0, incomeDay: 1 }],
    entries: [{ name: "Example Bill", kind: "cash", behavior: "variable", method: "Cash", dueDay: 3, amountCents: 0, paid: false }]
  }]
};
export function download(name, obj) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
