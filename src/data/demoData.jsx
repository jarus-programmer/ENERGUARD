// DANE DEMONSTRACYJNE - nie pochodzą z pomiarów
export const battery = { capacityWh: 5000, socPct: 72, reservePct: 20, etaD: 0.92, etaC: 0.95, maxW: 3000 };
export const PRIORITIES = ['Krytyczny', 'Wysoki', 'Średni', 'Niski'];
const d = (id, name, priority, avgW, peakW, from, to) => ({ id, name, priority, avgW, peakW, from, to, enabled: true });
export const devices = [
  d('router', 'Router', 0, 15, 15, 0, 24),
  d('phone', 'Ładowanie telefonów', 0, 20, 20, 18, 22),
  d('pump', 'Pompa CO', 0, 45, 60, 6, 22),
  d('fridge', 'Lodówka (średni pobór)', 1, 35, 120, 0, 24),
  d('led', 'Oświetlenie LED', 1, 40, 40, 17, 23),
  d('laptop', 'Laptop', 2, 60, 60, 9, 14),
  d('washer', 'Pralka', 3, 400, 2000, 18, 20),
  d('dish', 'Zmywarka', 3, 500, 2000, 20, 22),
];
devices.forEach((x) => { x.flex = x.id === 'washer' || x.id === 'dish'; });
