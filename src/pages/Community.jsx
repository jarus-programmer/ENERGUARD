import { useEffect, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { t } from '../i18n';
import { supabase } from '../services/supabase';

const TYPES = { point: ['Punkt pomocy', '#19B9F2'], share: ['Udostępniam ładowanie', '#24D18A'], need: ['Potrzebuję energii', '#FFB547'] };
const DEMO = [
  { id: 'a', type: 'point', name: 'DEMO: punkt ładowania A', pos: [52.232, 21.006] },
  { id: 'b', type: 'share', name: 'DEMO: ładowanie telefonów B', pos: [52.24, 21.03] },
];

function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem('eg3-points')) ?? [];
  } catch {
    return [];
  }
}

function fromRow(row) {
  return { id: row.id, type: row.type, name: row.name, pos: [row.lat, row.lng], userId: row.user_id };
}

function typeOf(point) {
  return TYPES[point.type] ?? TYPES.point;
}

export default function Community({ language, userId }) {
  const [local, setLocal] = useState(loadLocal);
  const [shared, setShared] = useState([]);
  const [type, setType] = useState('point');
  const [name, setName] = useState('');
  const [pos, setPos] = useState(null);
  const [layer, setLayer] = useState(null);
  const [error, setError] = useState('');

  let own = local;
  let note = t('Kliknij mapę, aby wskazać miejsce. Zgłoszenia zostają tylko na tym urządzeniu. Nie wpisuj danych osobowych.');
  if (userId) {
    own = shared;
    note = t('Kliknij mapę, aby wskazać miejsce. Zgłoszenia widzą wszyscy zalogowani. Nie wpisuj danych osobowych.');
  }
  const all = [...DEMO, ...own];

  async function refresh() {
    const response = await supabase.from('community_points').select('*').order('created_at', { ascending: false });
    if (response.error) {
      setError(response.error.message);
      return;
    }
    setShared(response.data.map(fromRow));
  }

  useEffect(() => {
    if (userId) {
      refresh();
    }
  }, [userId]);

  useEffect(() => {
    const map = L.map('map').setView([52.232, 21.015], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    map.on('click', (e) => setPos([e.latlng.lat, e.latlng.lng]));
    setLayer(L.layerGroup().addTo(map));
    return () => map.remove();
  }, []);

  useEffect(() => {
    if (!layer) {
      return;
    }
    layer.clearLayers();
    all.forEach((point) => {
      const text = document.createElement('span');
      text.textContent = t(point.name);
      L.circleMarker(point.pos, { radius: 10, color: typeOf(point)[1], fillOpacity: 0.8 }).bindPopup(text).addTo(layer);
    });
    if (pos) {
      L.circleMarker(pos, { radius: 8, color: '#F05252' }).addTo(layer);
    }
  }, [layer, local, shared, pos, language]);

  useEffect(() => localStorage.setItem('eg3-points', JSON.stringify(local)), [local]);

  async function add() {
    let [lat, lng] = pos;
    if (type === 'need') {
      // nie ujawniamy dokładnego adresu osoby w potrzebie
      lat = Number(lat.toFixed(3));
      lng = Number(lng.toFixed(3));
    }
    const point = { id: window.crypto.randomUUID?.(), type, name: name.trim() };
    if (userId) {
      const row = { ...point, user_id: userId, lat, lng, created_at: new Date().toISOString() };
      const response = await supabase.from('community_points').insert(row);
      if (response.error) {
        setError(response.error.message);
        return;
      }
      setError('');
      refresh();
    } else {
      setLocal([...local, { ...point, id: point.id ?? String(Date.now()), pos: [lat, lng] }]);
    }
    setName('');
    setPos(null);
  }

  async function remove(id) {
    if (!userId) {
      setLocal(local.filter((point) => point.id !== id));
      return;
    }
    const response = await supabase.from('community_points').delete().eq('id', id);
    if (response.error) {
      setError(response.error.message);
      return;
    }
    refresh();
  }

  function canRemove(point) {
    if (userId) {
      return point.userId === userId;
    }
    return local.includes(point);
  }

  return (
    <>
      <div id="map" className="rounded-4 z-0" style={{ height: 360 }} />
      <div className="card card-body gap-2">
        <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(TYPES).map(([key, value]) => <option key={key} value={key}>{t(value[0])}</option>)}
        </select>
        <input className="form-control" placeholder={t('Krótki opis')} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-info" disabled={!name.trim() || !pos} onClick={add}>{t('Zapisz zgłoszenie')}</button>
        <div className="small text-secondary">{note}</div>
        {error && <div className="alert alert-danger mb-0">{t('Błąd bazy danych')}: {error}</div>}
      </div>
      <ul className="list-group">
        {all.map((point) => (
          <li key={point.id} className="list-group-item d-flex justify-content-between gap-2">
            <span>{t(typeOf(point)[0])}: {t(point.name)}</span>
            {canRemove(point) && <button className="btn btn-sm btn-outline-danger" onClick={() => remove(point.id)}>{t('Usuń')}</button>}
          </li>
        ))}
      </ul>
    </>
  );
}
