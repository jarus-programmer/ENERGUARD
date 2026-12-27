import { t } from '../i18n';
import { useEffect, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
const TYPES = { point: ['Punkt pomocy', '#19B9F2'], share: ['Udostępniam ładowanie', '#24D18A'], need: ['Potrzebuję energii', '#FFB547'] };
const DEMO = [
  { id: 'a', type: 'point', name: 'DEMO: punkt ładowania A', pos: [52.232, 21.006] },
  { id: 'b', type: 'share', name: 'DEMO: ładowanie telefonów B', pos: [52.24, 21.03] },
];
export default function Community({ language }) {
  const [own, setOwn] = useState(() => { try { return JSON.parse(localStorage.getItem('eg3-points')) ?? []; } catch { return []; } });
  const [type, setType] = useState('point');
  const [name, setName] = useState('');
  const [pos, setPos] = useState(null);
  const [layer, setLayer] = useState(null);
  const all = [...DEMO, ...own];
  useEffect(() => {
    const map = L.map('map').setView([52.232, 21.015], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    map.on('click', (e) => setPos([e.latlng.lat, e.latlng.lng]));
    setLayer(L.layerGroup().addTo(map));
    return () => map.remove();
  }, []);
  useEffect(() => {
    if (!layer) return;
    layer.clearLayers();
    all.forEach((p) => {
      const text = document.createElement('span');
      text.textContent = t(p.name);
      L.circleMarker(p.pos, { radius: 10, color: TYPES[p.type][1], fillOpacity: 0.8 }).bindPopup(text).addTo(layer);
    });
    if (pos) L.circleMarker(pos, { radius: 8, color: '#F05252' }).addTo(layer);
  }, [layer, own, pos, language]);
  useEffect(() => { localStorage.setItem('eg3-points', JSON.stringify(own)); }, [own]);
  const add = () => { setOwn([...own, { id: Date.now(), type, name: name.trim(), pos }]); setName(''); setPos(null); };
  return (
    <>
      <div id="map" className="rounded-4 z-0" style={{ height: 360 }} />
      <div className="card card-body gap-2">
        <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{t(v[0])}</option>)}</select>
        <input className="form-control" placeholder={t('Krótki opis')} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-info" disabled={!name.trim() || !pos} onClick={add}>{t('Zapisz zgłoszenie')}</button>
        <div className="small text-secondary">{t('Kliknij mapę, aby wskazać miejsce. Zgłoszenia zostają tylko na tym urządzeniu. Nie wpisuj danych osobowych.')}</div>
      </div>
      <ul className="list-group">
        {all.map((p) => <li key={p.id} className="list-group-item d-flex justify-content-between gap-2"><span>{t(TYPES[p.type][0])}: {t(p.name)}</span>{own.includes(p) && <button className="btn btn-sm btn-outline-danger" onClick={() => setOwn(own.filter((x) => x.id !== p.id))}>{t('Usuń')}</button>}</li>)}
      </ul>
    </>
  );
}
