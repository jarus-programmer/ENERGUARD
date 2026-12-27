import { hoursOf } from '../engine/optimizer/scheduleLoads';
import { t } from '../i18n';
import { Fragment, useState } from 'react';
import { PRIORITIES } from '../data/demoData';

const ICONS = { router: 'router', phone: 'phone', pump: 'thermometer-half', fridge: 'snow', led: 'lightbulb', laptop: 'laptop', washer: 'droplet', dish: 'cup-straw' };

function NumberField({ label, value, min = 0, max = 100000, onSave }) {
  function save(event) {
    const number = Number(event.target.value) || 0;
    onSave(Math.min(max, Math.max(min, number)));
  }
  return (
    <label>
      {label}
      <input className="form-control" type="number" key={value} defaultValue={value} onBlur={save} />
    </label>
  );
}

function DeviceRow({ device, open, onToggle, onChange, onRemove }) {
  let flexMark = '–';
  if (device.flex) {
    flexMark = '✓';
  }

  return (
    <tbody>
      <tr>
        <td><i className={`bi bi-${ICONS[device.id] ?? 'plug'} fs-5 text-secondary`} /></td>
        <td>{t(device.name)}</td>
        <td>
          <strong>{device.avgW} W</strong>
          <div className="small text-secondary">
            {t('do')} {device.peakW} W · {Math.round(device.avgW * hoursOf(device))} Wh
          </div>
        </td>
        <td>{device.from}:00–{device.to}:00</td>
        <td className="text-center">{flexMark}</td>
        <td className="text-end">
          <button className="btn btn-sm" aria-label={`Edytuj: ${t(device.name)}`} onClick={onToggle}>
            <i className="bi bi-three-dots-vertical" />
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan="6" className="bg-body-tertiary">
            <div className="fields align-items-end">
              <label>
                {t('Nazwa')}
                <input className="form-control" value={t(device.name)} onChange={(e) => onChange('name', e.target.value)} />
              </label>
              <label>
                {t('Priorytet')}
                <select className="form-select" value={device.priority} onChange={(e) => onChange('priority', Number(e.target.value))}>
                  {PRIORITIES.map((name, index) => <option key={name} value={index}>{t(name)}</option>)}
                </select>
              </label>
              <NumberField label={t('Średni pobór (W)')} value={device.avgW} onSave={(v) => onChange('avgW', v)} />
              <NumberField label={t('Moc szczytowa (W)')} value={device.peakW} onSave={(v) => onChange('peakW', v)} />
              <NumberField label={t('Od godziny')} value={device.from} max={23} onSave={(v) => onChange('from', Math.round(v))} />
              <NumberField label={t('Do godziny')} value={device.to} max={24} onSave={(v) => onChange('to', Math.round(v))} />
              <label>
                <input className="form-check-input me-2" type="checkbox" checked={!!device.flex} onChange={(e) => onChange('flex', e.target.checked)} />
                {t('Można przesuwać')}
              </label>
              <button className="btn btn-outline-danger" onClick={onRemove}>{t('Usuń')}</button>
            </div>
          </td>
        </tr>
      )}
    </tbody>
  );
}

export default function EnergyManager({ battery, setBattery, devices, setDevices }) {
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);
  const [closed, setClosed] = useState([]);
  const found = devices.filter((d) => d.name.toLowerCase().includes(query.toLowerCase()));

  function changeBattery(key, value) {
    setBattery({ ...battery, [key]: value });
  }

  function changeDevice(id, key, value) {
    const updated = devices.map((device) => {
      if (device.id !== id) {
        return device;
      }
      return { ...device, [key]: value };
    });
    setDevices(updated);
  }

  function toggleRow(id) {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
  }

  function toggleGroup(priority) {
    if (closed.includes(priority)) {
      setClosed(closed.filter((item) => item !== priority));
      return;
    }
    setClosed([...closed, priority]);
  }

  function addDevice() {
    const id = String(Date.now());
    setDevices([...devices, { id, name: t('Nowe urządzenie'), priority: 2, avgW: 50, peakW: 50, from: 8, to: 10, enabled: true, flex: false }]);
    setQuery('');
    setClosed([]);
    setOpenId(id);
  }

  return (
    <>
      <div className="card card-body">
        <h2>{t('Magazyn energii')}</h2>
        <div className="fields">
          <NumberField label={t('Pojemność (Wh)')} value={battery.capacityWh} min={1} onSave={(v) => changeBattery('capacityWh', v)} />
          <NumberField label={t('Naładowanie (%)')} value={battery.socPct} max={100} onSave={(v) => changeBattery('socPct', v)} />
          <NumberField label={t('Moc wyjściowa (W)')} value={battery.maxW} onSave={(v) => changeBattery('maxW', v)} />
          <NumberField label={t('Sprawność (%)')} value={Math.round(battery.etaD * 100)} min={50} max={100} onSave={(v) => changeBattery('etaD', v / 100)} />
        </div>
      </div>

      <input className="form-control" type="search" placeholder={t('Szukaj urządzenia')} value={query} onChange={(e) => setQuery(e.target.value)} />

      <div className="card table-responsive">
        <table className="table devices mb-0">
          <thead>
            <tr><th></th><th>{t('Nazwa')}</th><th>{t('Pobór')}</th><th>{t('Godziny')}</th><th className="text-center">{t('Przesuwalne')}</th><th></th></tr>
          </thead>
          {PRIORITIES.map((name, priority) => (
            <Fragment key={name}>
              <tbody>
                <tr>
                  <td colSpan="6" className="group bg-body-tertiary" onClick={() => toggleGroup(priority)}>
                    <i className="bi bi-chevron-expand me-2" />
                    {t('Priorytet')}: {t(name).toLowerCase()}
                  </td>
                </tr>
              </tbody>
              {!closed.includes(priority) &&
                found
                  .filter((device) => device.priority === priority)
                  .map((device) => (
                    <DeviceRow
                      key={device.id}
                      device={device}
                      open={openId === device.id}
                      onToggle={() => toggleRow(device.id)}
                      onChange={(key, value) => changeDevice(device.id, key, value)}
                      onRemove={() => setDevices(devices.filter((d) => d.id !== device.id))}
                    />
                  ))}
            </Fragment>
          ))}
        </table>
      </div>

      <div className="small text-secondary">{t('Wartości typowe. Zmierz urządzenie watomierzem i wpisz własne.')}</div>

      <button className="fab" onClick={addDevice}>
        <i className="bi bi-plus-lg me-2" />
        {t('Dodaj urządzenie')}
      </button>
    </>
  );
}
