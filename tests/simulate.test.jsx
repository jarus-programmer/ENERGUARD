import { describe, it, expect } from 'vitest';
import { simulateOutage, usableWh } from '../src/engine/simulation/simulateOutage';
import { battery, devices } from '../src/data/demoData';
const run = (o) => simulateOutage({ battery, devices, hours: 24, ...o });
describe('silnik', () => {
  it('energia dostępna', () => expect(usableWh(battery)).toBeCloseTo(2392));
  it('zapotrzebowanie strategii', () => {
    expect(run({ strategy: 'survival' }).demandWh).toBeCloseTo(1160);
    expect(run({ strategy: 'balanced' }).demandWh).toBeCloseTo(2240);
    expect(run({ strategy: 'comfort' }).demandWh).toBeCloseTo(4340);
  });
  it('65% baterii nie wystarcza na Balanced', () => {
    expect(run({}).firstCutAt).toBeNull();
    expect(run({ battery: { ...battery, socPct: 65 } }).firstCutAt).not.toBeNull();
  });
  it('rezerwa nienaruszona', () => expect(run({ strategy: 'comfort' }).endSocPct).toBeGreaterThanOrEqual(20));
});

it('auto: przy 40% nie zasila średniego priorytetu', () => {
  const result = run({ strategy: 'auto', startHour: 10, battery: { ...battery, socPct: 40 } });
  expect(result.series[0].on).toContain('router');
  expect(result.series[0].on).not.toContain('laptop');
});
