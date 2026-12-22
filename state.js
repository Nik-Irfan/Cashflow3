/* Shared state: one place for data, current month, current view.
   render() is registered by app.js to avoid circular imports. */
import { load, monthKeyOf } from "./store.js";

const savedData = load();
const todayKey = monthKeyOf();
const savedKeys = savedData.months.map(m => m.monthKey).sort();
/* If imported month is in future, open that month, not empty today month. */
const startKey = savedKeys.includes(todayKey)
  ? todayKey
  : (savedKeys.length && savedKeys[savedKeys.length - 1] > todayKey
      ? savedKeys[savedKeys.length - 1]
      : todayKey);

export const state = {
  data: savedData,
  key: startKey,
  view: "month",        /* month | timeline | trend | settings */
  trendMetric: "cash",  /* cash | credit | overall */
  expenseTrend: ""      /* selected variable expense name */
};

let renderFn = () => {};
export function setRender(fn) { renderFn = fn; }
export function render() { renderFn(); }
