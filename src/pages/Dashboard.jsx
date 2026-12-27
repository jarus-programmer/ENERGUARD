import { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { isActive, pvPower, simulateOutage, usableWh } from '../engine/simulation/simulateOutage';
import { t } from '../i18n';

const HORIZON = 72;

function activeAt(devices, hour) {
  return devices.filter((device) => device.enabled && isActive(device, hour));
}

function total(list, key) {
  return list.reduce((sum, item) => sum + item[key], 0);
}

function formatClock(hours) {
  const minutes = String((hours % 1) * 60).padStart(2, '0');
  return `${Math.floor(hours) % 24}:${minutes}`;
}

function formatDay(days) {
  if (days === 0) {
    return t('dziś');
  }
  if (days === 1) {
    return t('jutro');
  }
  return t('za {n} dni', { n: days });
}

function getHeadline(cutAt, startHour) {
  if (cutAt === null) {
    return t('Masz zapas na ponad 72 godziny');
  }
  const end = startHour + cutAt;
  return t('Zapas starczy: {d}, {c}', { d: formatDay(Math.floor(end / 24)), c: formatClock(end) });
}

function getBatteryNote(flow) {
  if (flow > 0) {
    return t('ładuje +{w} W', { w: flow });
  }
  if (flow < 0) {
    return t('rozładowuje −{w} W', { w: -flow });
  }
  return t('w gotowości');
}

// o ile dłużej zadziała sprzęt krytyczny po wyłączeniu jednego urządzenia
function getTips(input) {
  const base = simulateOutage(input).criticalFailAt;
  if (base === null) {
    return { base, tips: [] };
  }
  const tips = input.devices
    .filter((device) => device.enabled && device.priority > 0)
    .map((device) => {
      const others = input.devices.filter((item) => item.id !== device.id);
      const failAt = simulateOutage({ ...input, devices: others }).criticalFailAt ?? HORIZON;
      return { id: device.id, name: device.name, gain: failAt - base };
    })
    .filter((tip) => tip.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 3);
  return { base, tips };
}

function Wire({ path, active }) {
  return (
    <>
      <path d={path} style={{ stroke: 'var(--line)' }} strokeWidth="4" />
      {active && <path d={path} stroke="#1f6bff" strokeWidth="4" className="flow" />}
    </>
  );
}

function Terminal({ x, y, name, value }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="140" height="62" rx="16" style={{ fill: 'var(--surface-2)' }} />
      <text x="14" y="23" fontSize="13" style={{ fill: 'var(--muted)' }}>{name}</text>
      <text x="14" y="47" fontSize="20" fontWeight="600" style={{ fill: 'var(--text)' }}>{value}</text>
    </g>
  );
}

function Stat({ icon, label, value, note }) {
  return (
    <div className="col">
      <div className="card card-body h-100">
        <span className="icon"><i className={`bi bi-${icon}`} /></span>
        <div className="text-secondary mt-3">{label}</div>
        <div className="stat-value">{value}</div>
        {note && <div className="small text-secondary">{note}</div>}
      </div>
    </div>
  );
}

export default function Dashboard({ battery, devices, name }) {
  const [outage, setOutage] = useState(null);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pvOn, setPvOn] = useState(false);

  useEffect(() => {
    if (!outage || paused) {
      return;
    }
    const last = outage.series.length - 1;
    const timer = setInterval(() => setStep((value) => Math.min(value + 1, last)), 1000);
    return () => clearInterval(timer);
  }, [outage, paused]);

  const nowHour = new Date().getHours();
  const input = { battery, devices, hours: HORIZON, startHour: nowHour, pvOn };
  const forecast = simulateOutage({ ...input, strategy: 'balanced' });
  const { base, tips } = getTips({ ...input, strategy: 'comfort' });

  let hour = nowHour;
  let soc = battery.socPct;
  let pv = Math.round(pvPower(nowHour));
  let load = total(activeAt(devices, nowHour), 'avgW');
  let grid = Math.max(0, load - pv);
  let flow = 0;
  if (soc < 100) {
    flow = Math.max(0, pv - load);
  }
  if (outage) {
    const frame = outage.series[step];
    hour = (outage.startHour + step * 0.25) % 24;
    soc = frame.socPct;
    pv = frame.pvW;
    load = frame.loadW;
    grid = 0;
    flow = pv - load;
  }

  let gridText = `${grid} W`;
  let listText = t('Od teraz, strategia Balanced. Kreskowanie to czas po pierwszej przerwie.');
  if (outage) {
    gridText = t('odcięta');
    listText = t('Poniżej 50% wyłącza priorytety średni i niski, poniżej 35% także wysoki.');
  }
  let pauseText = t('Pauza');
  if (paused) {
    pauseText = t('Wznów');
  }
  let greeting = t('Cześć');
  if (name) {
    greeting = `${t('Cześć')}, ${name}`;
  }

  const alerts = [];
  if (soc <= battery.reservePct + 10) {
    alerts.push(t('Magazyn jest blisko rezerwy.'));
  }
  if (!outage && total(activeAt(devices, nowHour), 'peakW') > battery.maxW) {
    alerts.push(t('Moc szczytowa przekracza limit falownika.'));
  }

  const day = [...Array(24).keys()].map((time) => ({
    time: `${time}:00`,
    load: total(activeAt(devices, time), 'avgW'),
  }));

  function start() {
    const { series } = simulateOutage({ ...input, strategy: 'auto' });
    setStep(0);
    setPaused(false);
    setOutage({ series, startHour: nowHour });
  }

  function getRow(device) {
    if (outage) {
      if (outage.series[step].on.includes(device.id)) {
        return { width: 100, label: `${device.avgW} W` };
      }
      if (!isActive(device, hour)) {
        return { width: 0, label: t('poza godzinami') };
      }
      return { width: 0, label: t('wyłączone') };
    }
    if (device.priority > 1) {
      return { width: 0, label: t('wyłączone') };
    }
    const cut = forecast.events.find((event) => event.id === device.id);
    if (!cut) {
      return { width: 100, label: '72+ h' };
    }
    return { width: (cut.at / HORIZON) * 100, label: `${cut.at} h` };
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <div className="text-secondary">{greeting}</div>
          <h1 className="mb-0">{getHeadline(forecast.firstCutAt, nowHour)}</h1>
        </div>
        {!outage && (
          <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-info" onClick={start}>{t('Odłącz sieć (symulacja)')}</button>
            <a href="#/blackout" className="btn btn-outline-secondary">{t('Symuluj awarię')}</a>
          </div>
        )}
      </div>
      <label className="small text-secondary">
        <input className="form-check-input me-2" type="checkbox" checked={pvOn} disabled={Boolean(outage)} onChange={(e) => setPvOn(e.target.checked)} />
        {t('PV działa w trybie wyspowym')}
      </label>

      {outage && (
        <div className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-0">
          <div>
            <strong>{t('Godzina {c}, bez prądu od {h} h', { c: formatClock(hour), h: (step + 1) * 0.25 })}</strong>
            <div className="small">{t('Symulacja, czas przyspieszony: 1 s to 15 minut.')}</div>
          </div>
          <div className="d-flex gap-2">
            <button className="btn btn-outline-secondary" onClick={() => setPaused(!paused)}>{pauseText}</button>
            <button className="btn btn-info" onClick={() => setOutage(null)}>{t('Przywróć sieć')}</button>
          </div>
        </div>
      )}
      {alerts.map((text) => <div key={text} className="alert alert-warning py-2 mb-0">{text}</div>)}

      <div className="row row-cols-1 row-cols-sm-3 g-3">
        <Stat icon="battery-half" label={t('Magazyn')} value={`${Math.round(soc)}%`} note={getBatteryNote(flow)} />
        <Stat icon="lightning-charge" label={t('Dostępne')} value={`${Math.round(usableWh({ ...battery, socPct: soc }))} Wh`} />
        <Stat icon="plug" label={t('Pobór teraz')} value={`${load} W`} />
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card card-body h-100">
            <svg viewBox="0 0 340 260" fill="none" className="w-100" role="img" aria-label={`${Math.round(soc)}%, PV ${pv} W, ${load} W`}>
              <Wire path="M80 70 V130" active={pv > 0} />
              <Wire path="M260 70 V130" active={grid > 0} />
              <Wire path="M80 130 V190" active={flow > 0} />
              <Wire path="M80 190 V130" active={flow < 0} />
              <Wire path="M260 130 V190" active={load > 0} />
              <path d="M20 130 H320" strokeWidth="6" strokeLinecap="round" style={{ stroke: 'var(--muted)' }} />
              {outage && <path d="M250 90 l20 20 m0 -20 l-20 20" stroke="#ff5d5d" strokeWidth="4" />}
              <Terminal x={10} y={8} name={t('Fotowoltaika')} value={`${pv} W`} />
              <Terminal x={190} y={8} name={t('Sieć')} value={gridText} />
              <Terminal x={10} y={190} name={t('Magazyn')} value={`${Math.round(soc)}%`} />
              <Terminal x={190} y={190} name={t('Dom')} value={`${load} W`} />
            </svg>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card card-body h-100">
            <h2>{t('Co wyłączyć, żeby zyskać czas')}</h2>
            {base === null && <p className="text-success">{t('Nic nie trzeba wyłączać: sprzęt krytyczny wytrzyma ponad 72 h.')}</p>}
            {base !== null && <p className="text-secondary">{t('Przy normalnym używaniu sprzęt krytyczny wytrzyma {h} h.', { h: base })}</p>}
            {tips.map((tip) => (
              <div key={tip.id} className="d-flex justify-content-between border-top py-3">
                <span>{t(tip.name)}</span>
                <strong className="text-success">+{tip.gain} h</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card card-body">
        <h2>{t('Urządzenia')}</h2>
        <p className="small text-secondary">{listText}</p>
        {devices
          .filter((device) => device.enabled)
          .sort((a, b) => a.priority - b.priority)
          .map((device) => {
            const row = getRow(device);
            let style = 'runtime-fill partial';
            if (row.width === 100) {
              style = 'runtime-fill';
            }
            return (
              <div key={device.id} className="runtime-row">
                <div>
                  {t(device.name)}
                  <div className="small text-secondary">{t('Średnio {a} W, do {p} W', { a: device.avgW, p: device.peakW })}</div>
                </div>
                <div className="runtime-track">
                  <span className={style} style={{ width: `${row.width}%` }} />
                </div>
                <span className="text-end">{row.label}</span>
              </div>
            );
          })}
      </div>

      <div className="card card-body">
        <h2>{t('Zużycie w ciągu doby')}</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={day}>
            <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={20} />
            <YAxis unit=" W" width={58} tickLine={false} axisLine={false} />
            <Tooltip cursor={false} contentStyle={{ background: 'var(--surface-2)', border: 0, borderRadius: 12 }} />
            <Bar dataKey="load" name={t('Zużycie')} fill="#1f6bff" radius={[6, 6, 2, 2]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
