const STEP_HOURS = 0.25; // symulacja liczy co 15 minut

export const STRATEGIES = {
  survival: [0],
  balanced: [0, 1],
  comfort: [0, 1, 2, 3],
  auto: [0, 1, 2, 3],
};

// tryb auto: im mniej energii, tym mniej zasilanych priorytetów
function priorityLimit(strategy, socPct) {
  if (strategy !== 'auto' || socPct > 50) {
    return 3;
  }
  if (socPct > 35) {
    return 1;
  }
  return 0;
}

// Uproszczony profil instalacji PV 4 kWp
const PV_PROFILES = {
  winter: { sunrise: 8, sunset: 16, peakW: 1000 },
  summer: { sunrise: 5, sunset: 20, peakW: 2800 },
};

export function isActive({ from, to }, hour) {
  if (from < to) {
    return hour >= from && hour < to;
  }
  // przedział przez północ, np. 22:00-06:00
  return hour >= from || hour < to;
}

export function pvPower(hour, season = 'winter') {
  const { sunrise, sunset, peakW } = PV_PROFILES[season];
  if (hour <= sunrise || hour >= sunset) {
    return 0;
  }
  const dayProgress = (hour - sunrise) / (sunset - sunrise);
  return peakW * Math.sin(Math.PI * dayProgress);
}

export function usableWh(battery) {
  const percent = battery.socPct - battery.reservePct;
  const storedWh = (battery.capacityWh * percent) / 100;
  return Math.max(0, storedWh) * battery.etaD;
}

export function simulateOutage({
  battery,
  devices,
  hours,
  strategy = 'balanced',
  pvOn = false,
  season = 'winter',
  startHour = 0,
}) {
  const reserveWh = (battery.capacityWh * battery.reservePct) / 100;
  let storedWh = (battery.capacityWh * battery.socPct) / 100;
  let demandWh = 0;
  let servedWh = 0;
  let criticalFailAt = null;
  const series = [];
  const cuts = {};

  const allowed = devices
    .filter((device) => device.enabled && STRATEGIES[strategy].includes(device.priority))
    .sort((a, b) => a.priority - b.priority);

  for (let time = 0; time < hours; time += STEP_HOURS) {
    const hour = (startHour + time) % 24;
    let pvW = 0;
    if (pvOn) {
      pvW = pvPower(hour, season);
    }
    let loadW = 0;
    let peakW = 0;
    const on = [];
    const limit = priorityLimit(strategy, (storedWh / battery.capacityWh) * 100);

    for (const device of allowed.filter((item) => isActive(item, hour) && item.priority <= limit)) {
      demandWh += device.avgW * STEP_HOURS;

      const missingW = Math.max(0, loadW + device.avgW - pvW);
      const neededWh = (missingW * STEP_HOURS) / battery.etaD;
      const availableWh = Math.max(0, storedWh - reserveWh);
      const powerFits = peakW + device.peakW <= battery.maxW;
      const energyFits = neededWh <= availableWh + 1e-9;

      if (powerFits && energyFits) {
        loadW += device.avgW;
        peakW += device.peakW;
        on.push(device.id);
      } else {
        cuts[device.id] ??= { id: device.id, name: device.name, at: time };
        if (device.priority === 0) {
          criticalFailAt ??= time;
        }
      }
    }

    // najpierw rozładowanie, potem ładowanie nadwyżką z PV
    storedWh -= (Math.max(0, loadW - pvW) * STEP_HOURS) / battery.etaD;
    const surplusW = Math.min(Math.max(0, pvW - loadW), battery.maxW);
    const chargedWh = surplusW * STEP_HOURS * battery.etaC;
    storedWh = Math.min(battery.capacityWh, storedWh + chargedWh);
    servedWh += loadW * STEP_HOURS;

    const socPct = Number(((storedWh / battery.capacityWh) * 100).toFixed(1));
    series.push({ t: time + STEP_HOURS, socPct, loadW, pvW: Math.round(pvW), on });
  }

  const events = Object.values(cuts).sort((a, b) => a.at - b.at);

  return {
    series,
    events,
    demandWh,
    servedWh,
    criticalFailAt,
    firstCutAt: events[0]?.at ?? null,
    endSocPct: series.at(-1).socPct,
  };
}
