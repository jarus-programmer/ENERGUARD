import { t } from '../i18n';
import { useState } from 'react';
import { scheduleLoads } from '../engine/optimizer/scheduleLoads';
export default function Optimizer({ battery, devices, setDevices }) {
  const [season, setSeason] = useState('winter');
  const r = scheduleLoads(devices, { maxW: battery.maxW, season });
  function apply() {
    const updated = devices.map((device) => {
      const move = r.moves.find((item) => item.id === device.id);
      if (!move) {
        return device;
      }
      return { ...device, from: move.from, to: move.to };
    });
    setDevices(updated);
  }
  return (
    <>
      <p className="text-secondary">{t('Algorytm zachłanny szuka między 7:00 a 22:00 godzin z największym udziałem energii ze słońca, bez przekraczania limitu mocy.')}</p>
      <select className="form-select" value={season} onChange={(e) => setSeason(e.target.value)}><option value="winter">{t('Dzień zimowy')}</option><option value="summer">{t('Dzień letni')}</option></select>
      <div className="card card-body">
        <p className="display-5 fw-bold text-success">{Math.round(r.before - r.after)} Wh</p>
        <p>{t('mniej z sieci na dobę')} ({Math.round(r.before)} → {Math.round(r.after)} Wh)</p>
      </div>
      {r.moves.map((m) => <div key={m.id} className="card card-body"><h2>{t(m.name)}: {m.from}:00–{m.to}:00</h2><p>{t('Słońce pokrywa około {p}% energii tego cyklu.', { p: m.pvShare })}</p></div>)}
      {r.moves.length > 0 && <button className="btn btn-info align-self-start" onClick={apply}>{t('Zastosuj harmonogram')}</button>}
      {r.moves.length === 0 && <p>{t('Zaznacz urządzenie jako przesuwalne w zakładce Urządzenia.')}</p>}
    </>
  );
}
