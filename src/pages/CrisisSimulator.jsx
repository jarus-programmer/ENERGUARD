import { t } from '../i18n';
import { useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { simulateOutage } from '../engine/simulation/simulateOutage';
import { PRIORITIES } from '../data/demoData';

const STRATEGY_INFO = {
  survival: 'Survival: tylko krytyczne',
  balanced: 'Balanced: krytyczne i wysokie',
  comfort: 'Comfort: wszystkie',
};

function getVerdict(result) {
  if (result.criticalFailAt !== null) {
    return ['alert-danger', t('Sprzęt krytyczny traci zasilanie po {h} h', { h: result.criticalFailAt })];
  }
  if (result.firstCutAt !== null) {
    return ['alert-warning', t('Pierwsze ograniczenie po {h} h', { h: result.firstCutAt })];
  }
  return ['alert-success', t('Wybrane urządzenia działają przez całą awarię')];
}

function getButtonClass(selected) {
  if (selected) {
    return 'btn btn-info';
  }
  return 'btn btn-outline-secondary';
}

function Slider({ label, value, max, onChange }) {
  return (
    <label className="d-block">
      {label}: <strong>{value}%</strong>
      <input
        className="form-range"
        type="range"
        min="0"
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export default function CrisisSimulator({ battery, setBattery, devices, setDevices }) {
  const [hours, setHours] = useState(24);
  const [strategy, setStrategy] = useState('balanced');
  const [pvOn, setPvOn] = useState(false);
  const [season, setSeason] = useState('winter');

  const result = simulateOutage({ battery, devices, hours, strategy, pvOn, season });
  const [verdictStyle, verdictText] = getVerdict(result);

  function changeDevice(id, changes) {
    const updated = devices.map((device) => {
      if (device.id !== id) {
        return device;
      }
      return { ...device, ...changes };
    });
    setDevices(updated);
  }

  return (
    <>

      <div className={`alert ${verdictStyle} verdict fs-5 fw-bold mb-0`}>{verdictText}</div>

      <div className="row g-3">
        <div className="col-lg-4">
          <div className="card card-body gap-3">
            <h2 className="h5">{t('1. Długość awarii')}</h2>
            <div className="btn-group">
              {[6, 12, 24, 48].map((value) => (
                <button key={value} className={getButtonClass(hours === value)} onClick={() => setHours(value)}>
                  {value} h
                </button>
              ))}
            </div>

            <h2 className="h5">{t('2. Strategia')}</h2>
            {Object.entries(STRATEGY_INFO).map(([key, text]) => (
              <button key={key} className={getButtonClass(strategy === key)} onClick={() => setStrategy(key)}>
                {t(text)}
              </button>
            ))}

            <h2 className="h5">{t('3. Zasilanie')}</h2>
            <Slider label={t('Naładowanie')} value={battery.socPct} max={100} onChange={(socPct) => setBattery({ ...battery, socPct })} />
            <Slider label={t('Rezerwa')} value={battery.reservePct} max={50} onChange={(reservePct) => setBattery({ ...battery, reservePct })} />
            <label>
              <input className="form-check-input me-2" type="checkbox" checked={pvOn} onChange={(event) => setPvOn(event.target.checked)} />
              {t('PV działa w trybie wyspowym')}
            </label>
            {pvOn && (
              <select className="form-select" value={season} onChange={(event) => setSeason(event.target.value)}>
                <option value="winter">{t('Dzień zimowy')}</option>
                <option value="summer">{t('Dzień letni')}</option>
              </select>
            )}
          </div>
        </div>

        <div className="col-lg-8 d-flex flex-column gap-3">
          <div className="card card-body">
            <h2 className="h5">{t('Poziom magazynu (godziny od 00:00)')}</h2>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={result.series}>
                <XAxis dataKey="t" unit=" h" />
                <YAxis domain={[0, 100]} unit="%" />
                <Tooltip />
                <Area dataKey="socPct" name={t('Magazyn')} stroke="#0b86b8" fill="#0b86b833" />
              </AreaChart>
            </ResponsiveContainer>
            <div>
              {t('Na koniec')}: <strong>{result.endSocPct}%</strong>. {t('Zasilone')} {Math.round(result.servedWh)} /{' '}
              {Math.round(result.demandWh)} Wh.
            </div>
          </div>
          <ul className="list-group">
            {result.events.map((event) => (
              <li key={event.name} className="list-group-item">
                {event.at} h, {t('ograniczenie')}: <strong>{t(event.name)}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card card-body gap-2">
        <h2 className="h5">{t('Urządzenia i priorytety')}</h2>
        {devices.map((device) => (
          <div key={device.id} className="d-flex justify-content-between gap-2 border-bottom pb-2">
            <label>
              <input className="form-check-input me-2" type="checkbox" checked={device.enabled} onChange={(event) => changeDevice(device.id, { enabled: event.target.checked })} />
              {t(device.name)} ({device.avgW} W)
            </label>
            <select className="form-select w-auto" aria-label={`${t('Priorytet')}: ${t(device.name)}`} value={device.priority} onChange={(event) => changeDevice(device.id, { priority: Number(event.target.value) })}>
              {PRIORITIES.map((name, index) => (
                <option key={name} value={index}>{t(name)}</option>
              ))}
            </select>
          </div>
        ))}
        <div className="small text-warning">{t('Model uproszczony. Nie gwarantuje działania sprzętu medycznego.')}</div>
      </div>
    </>
  );
}
