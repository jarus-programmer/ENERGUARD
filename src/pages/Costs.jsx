import { t } from '../i18n';
import { useState } from 'react';
import { hoursOf } from '../engine/optimizer/scheduleLoads';
// pralka i zmywarka zwykle nie pracują codziennie
const DEFAULT_DAYS = { washer: 3, dish: 5 };

function addMonthlyKwh(device) {
  const days = device.days ?? DEFAULT_DAYS[device.id] ?? 7;
  const kwh = (device.avgW * hoursOf(device) * days * (30 / 7)) / 1000;
  return { ...device, days, kwh };
}

export default function Costs({ devices, setDevices }) {
  const [price, setPrice] = useState(1);
  const [off, setOff] = useState({});
  const rows = devices.filter((d) => d.enabled).map(addMonthlyKwh);

  function setDays(id, days) {
    const updated = devices.map((device) => {
      if (device.id !== id) {
        return device;
      }
      return { ...device, days };
    });
    setDevices(updated);
  }

  const total = rows.reduce((s, d) => s + d.kwh, 0) * price;
  const b = rows.filter((d) => !off[d.id]).reduce((s, d) => s + d.kwh, 0) * price;
  const zl = (v) => `${v.toFixed(2)} zł`;
  return (
    <>
      <label className="form-label">{t('Cena 1 kWh w zł (przykładowa, wpisz z rachunku)')}<input className="form-control" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(Math.max(0, +e.target.value))} /></label>
      <div className="d-flex flex-wrap gap-3">
        {[[t('Teraz'), total], [t('Scenariusz B'), b], [t('Oszczędność'), total - b]].map(([l, v]) => <div key={l} className="card card-body"><p className="text-secondary">{l}</p><p className="h4 fw-bold">{zl(v)}</p></div>)}
      </div>
      <div className="card card-body table-responsive">
        <table className="table costs"><thead><tr><th>{t('Urządzenie')}</th><th>{t('Dni w tygodniu')}</th><th>{t('kWh w 30 dni')}</th><th>{t('Koszt')}</th><th>{t('Wyłącz w B')}</th></tr></thead>
          <tbody>{rows.map((d) => <tr key={d.id}><td>{t(d.name)}</td><td><select className="form-select form-select-sm w-auto" aria-label={t('Dni w tygodniu')} value={d.days} onChange={(e) => setDays(d.id, Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}</select></td><td>{d.kwh.toFixed(1)}</td><td>{zl(d.kwh * price)}</td><td><input className="form-check-input" type="checkbox" aria-label={`Wyłącz: ${t(d.name)}`} checked={!!off[d.id]} onChange={(e) => setOff({ ...off, [d.id]: e.target.checked })} /></td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
