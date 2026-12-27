import { t } from '../i18n';
import { useEffect, useState } from 'react';
const ITEMS = ['Latarka i zapasowe baterie', 'Naładowany powerbank', 'Radio na baterie', 'Zapas wody i żywności', 'Apteczka i potrzebne leki', 'Gotówka', 'Spisane ważne numery (w tym 112)'];
export default function Emergency() {
  const [done, setDone] = useState(() => { try { return JSON.parse(localStorage.getItem('eg3-checks')) ?? {}; } catch { return {}; } });
  useEffect(() => { localStorage.setItem('eg3-checks', JSON.stringify(done)); }, [done]);
  return (
    <>
      <div className="card card-body">
        <h2>{t('Gotowe')}: {ITEMS.filter((i) => done[i]).length} / {ITEMS.length}</h2>
        {ITEMS.map((i) => <label key={i} className="d-block py-1"><input className="form-check-input" type="checkbox" checked={!!done[i]} onChange={(e) => setDone({ ...done, [i]: e.target.checked })} /> {t(i)}</label>)}
      </div>
      <div className="card card-body">
        <h2>{t('Oszczędzanie energii')}</h2>
        <p>{t('Rzadziej otwieraj lodówkę, przyciemnij ekrany i odłącz sprzęt, którego nie używasz.')}</p>
        <p className="text-danger mt-2">{t('Agregatu nie uruchamiaj w domu, garażu ani innym zamkniętym pomieszczeniu. Grozi to zatruciem czadem.')}</p>
      </div>
      <div className="card card-body">
        <h2>{t('Oficjalne źródła (wymagają internetu)')}</h2>
        <p><a href="https://www.gov.pl/web/rcb" target="_blank" rel="noreferrer">{t('Rządowe Centrum Bezpieczeństwa')}</a></p>
        <p><a href="https://www.gov.pl/web/poradnikbezpieczenstwa" target="_blank" rel="noreferrer">{t('Poradnik bezpieczeństwa')}</a></p>
      </div>
    </>
  );
}
