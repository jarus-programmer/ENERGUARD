import { isActive, pvPower } from '../simulation/simulateOutage';
const H = [...Array(24).keys()];
export const hoursOf = (d) => (d.to - d.from + 24) % 24 || 24;
const sum = (list, h, key) => list.filter((d) => isActive(d, h)).reduce((s, d) => s + d[key], 0);
export const gridWh = (list, season) => H.reduce((s, h) => s + Math.max(0, sum(list, h, 'avgW') - pvPower(h + 0.5, season)), 0);

/** Zachłannie układa urządzenia przesuwalne w godzinach 7-22. */
export function scheduleLoads(devices, { maxW, season }) {
  const on = devices.filter((d) => d.enabled);
  let plan = on.filter((d) => !d.flex);
  const moves = [];
  for (const d of on.filter((x) => x.flex).sort((a, b) => a.priority - b.priority || b.avgW - a.avgW)) {
    const len = hoursOf(d);
    let best = null;
    for (let from = 7; from + len <= 22; from++) {
      const c = { ...d, from, to: from + len };
      if (H.some((h) => isActive(c, h) && sum(plan, h, 'peakW') + c.peakW > maxW)) continue;
      const cost = gridWh([...plan, c], season);
      if (!best || cost < best.cost) best = { c, cost };
    }
    if (best) moves.push({ ...best.c, pvShare: Math.round(100 * (1 - (best.cost - gridWh(plan, season)) / (d.avgW * len || 1))) });
    plan = [...plan, best?.c ?? d];
  }
  return { moves, before: gridWh(on, season), after: gridWh(plan, season) };
}
