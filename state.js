/* Shared state: one place for data, current month, current view.
   render() is registered by app.js to avoid circular imports. */
import { load, monthKeyOf } from "./store.js";

export const state = {
  data: load(),
  key: monthKeyOf(),
  view: "month",        /* month | timeline | trend | settings */
  trendMetric: "cash"   /* cash | credit | overall */
};

let renderFn = () => {};
export function setRender(fn) { renderFn = fn; }
export function render() { renderFn(); }
