import { expect, it } from 'vitest';
import { scheduleLoads } from '../src/engine/optimizer/scheduleLoads';
import { devices } from '../src/data/demoData';
it('zmniejsza pobór z sieci', () => {
  const r = scheduleLoads(devices, { maxW: 3000, season: 'winter' });
  expect(r.after).toBeLessThan(r.before);
});
