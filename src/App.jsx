import CloudSync from './services/CloudSync';
import { supabase } from './services/supabase';
import Login from './pages/Login';
import { t, setLanguage } from './i18n';
import { useEffect, useState } from 'react';
import * as demo from './data/demoData';
import Dashboard from './pages/Dashboard';
import CrisisSimulator from './pages/CrisisSimulator';
import EnergyManager from './pages/EnergyManager';
import Optimizer from './pages/Optimizer';
import Community from './pages/Community';
import Emergency from './pages/Emergency';
import Costs from './pages/Costs';

const pages = [
  ['/', 'Dashboard', 'speedometer2', Dashboard], ['/blackout', t('Symulator awarii'), 'lightning-charge', CrisisSimulator],
  ['/manager', t('Urządzenia'), 'sliders', EnergyManager], ['/optimizer', t('Optymalizator'), 'calendar-check', Optimizer],
  ['/community', t('Społeczność'), 'geo-alt', Community], ['/emergency', t('Na wypadek awarii'), 'shield-exclamation', Emergency],
  ['/costs', t('Koszty energii'), 'wallet2', Costs],
];
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const current = () => location.hash.slice(1) || '/';

const SHORT_NAMES = { '/': 'Start', '/blackout': 'Awaria' };

function linkClass(selected, index) {
  const classes = [];
  if (selected) {
    classes.push('active');
  }
  if (index >= 4) {
    classes.push('extra');
  }
  return classes.join(' ');
}

function ConnectionStatus({ online, pending }) {
  if (!online) {
    return <span className="status">Offline</span>;
  }
  if (pending) {
    return <span className="status">{t('Synchronizacja oczekuje')}</span>;
  }
  return <span className="status online d-none d-sm-flex">Online</span>;
}

export default function App() {
  const [page, setPage] = useState(current);
  const [online, setOnline] = useState(navigator.onLine);
  const [battery, setBattery] = useState(() => load('eg3-battery', demo.battery));
  const [devices, setDevices] = useState(() => load('eg3-devices', demo.devices));

  const [more, setMore] = useState(false);
  const [theme, setTheme] = useState(() => load('eg4-theme', 'dark'));
  const [language, chooseLanguage] = useState(() => load('eg3-language', 'pl'));
  setLanguage(language);

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('eg4-theme', JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('eg3-language', JSON.stringify(language));
  }, [language]);

  const [session, setSession] = useState(undefined);
  const [demoMode, setDemoMode] = useState(() => load('eg-demo', false));
  useEffect(() => localStorage.setItem('eg-demo', JSON.stringify(demoMode)), [demoMode]);
  const [pending, setPending] = useState(false);
  const [dbError, setDbError] = useState('');
  const [checks, setChecks] = useState(() => load('eg3-checks', {}));
  useEffect(() => localStorage.setItem('eg3-checks', JSON.stringify(checks)), [checks]);

  useEffect(() => {
    if (!supabase) {
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  function applyCloud(row) {
    if (!row) {
      setBattery(demo.battery);
      setDevices(demo.devices);
      setChecks({});
      return;
    }
    if (row.battery?.capacityWh) {
      setBattery(row.battery);
    }
    if (row.devices?.length) {
      setDevices(row.devices);
    }
    setChecks(row.checks ?? {});
    if (row.language) {
      chooseLanguage(row.language);
    }
    if (row.theme) {
      setTheme(row.theme);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setDemoMode(false);
    setDbError('');
    setChecks({});
    localStorage.removeItem('eg-owner');
    localStorage.removeItem('eg-synced');
    setBattery(demo.battery);
    setDevices(demo.devices);
  }

  function toggleTheme() {
    if (theme === 'light') {
      setTheme('dark');
      return;
    }
    setTheme('light');
  }

  useEffect(() => {
    const route = () => {
      setPage(current());
      setMore(false);
      scrollTo(0, 0);
    };
    const network = () => setOnline(navigator.onLine);
    addEventListener('hashchange', route);
    addEventListener('online', network);
    addEventListener('offline', network);
    return () => {
      removeEventListener('hashchange', route);
      removeEventListener('online', network);
      removeEventListener('offline', network);
    };
  }, []);

  useEffect(() => localStorage.setItem('eg3-battery', JSON.stringify(battery)), [battery]);
  useEffect(() => localStorage.setItem('eg3-devices', JSON.stringify(devices)), [devices]);

  const [, title, , Page] = pages.find((item) => item[0] === page) ?? pages[0];

  let menuClass = 'menu';
  if (more) {
    menuClass = 'menu open';
  }

  if (supabase && session === undefined) {
    return null;
  }
  if (!session && !demoMode) {
    return <Login onDemo={() => setDemoMode(true)} language={language} onLanguage={chooseLanguage} />;
  }

  return (
    <>
      {session && (
        <CloudSync key={session.user.id} userId={session.user.id} online={online} data={{ battery, devices, checks, language, theme }} onLoad={applyCloud} onPending={setPending} onError={setDbError} />
      )}
      <header className="top">
        <a className="brand" href="#/">
          <i className="bi bi-lightning-charge-fill" /> ENERGUARD
        </a>
        <nav className={menuClass}>
          {pages.map(([path, name, icon], index) => (
            <a key={path} href={`#${path}`} className={linkClass(page === path, index)}>
              <i className={`bi bi-${icon}`} />
              <span className="long">{t(name)}</span>
              <span className="short">{t(SHORT_NAMES[path] ?? name)}</span>
            </a>
          ))}
          <button className="more-button" aria-expanded={more} onClick={() => setMore(!more)}>
            <i className="bi bi-three-dots" />
            {t('Więcej')}
          </button>
        </nav>
        <div className="tools">
          <ConnectionStatus online={online} pending={pending} />
          <select className="form-select form-select-sm w-auto" aria-label="Language" value={language} onChange={(e) => chooseLanguage(e.target.value)}>
            <option value="pl">PL</option>
            <option value="en">EN</option>
            <option value="uk">UA</option>
          </select>
          <button className="btn btn-sm btn-outline-secondary" aria-label="Dark mode" onClick={toggleTheme}>
            <i className="bi bi-circle-half" />
          </button>
          {session && (
            <button className="btn btn-sm btn-outline-secondary" aria-label={t('Wyloguj')} title={t('Wyloguj')} disabled={pending && !dbError} onClick={logout}>
              <i className="bi bi-box-arrow-right" />
            </button>
          )}
          {!session && (
            <button className="btn btn-sm btn-info" onClick={() => setDemoMode(false)}>{t('Zaloguj się')}</button>
          )}
        </div>
      </header>
      <main key={page} className="page d-flex flex-column gap-3">
        {page !== '/' && <h1>{t(title)}</h1>}
        {session && dbError && <div className="alert alert-danger mb-0">{t('Błąd bazy danych')}: {dbError}</div>}
        <Page language={language} userId={session?.user.id} checks={checks} setChecks={setChecks} name={session?.user.email.split('@')[0]} battery={battery} setBattery={setBattery} devices={devices} setDevices={setDevices} />
      </main>
    </>
  );
}
