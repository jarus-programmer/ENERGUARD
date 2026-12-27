import { useState } from 'react';
import { t } from '../i18n';
import { supabase } from '../services/supabase';

const ERRORS = {
  'Invalid login credentials': 'Nieprawidłowy e-mail lub hasło.',
  'Email not confirmed': 'Najpierw kliknij link potwierdzający w e-mailu.',
  'User already registered': 'Konto z tym adresem już istnieje.',
  'Failed to fetch': 'Brak połączenia z serwerem. Spróbuj ponownie.',
};

export default function Login({ onDemo }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [message, setMessage] = useState('');

  let title = t('Zaloguj się');
  let other = t('Załóż konto');
  if (isNew) {
    title = t('Załóż konto');
    other = t('Zaloguj się');
  }

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    const form = { email, password };
    let response;
    if (isNew) {
      response = await supabase.auth.signUp({ ...form, options: { emailRedirectTo: window.location.origin } });
    } else {
      response = await supabase.auth.signInWithPassword(form);
    }
    if (response.error) {
      setMessage(t(ERRORS[response.error.message] ?? response.error.message));
      return;
    }
    if (!response.data.session) {
      setMessage(t('Sprawdź skrzynkę i potwierdź adres e-mail.'));
    }
  }

  return (
    <div className="login">
      <form className="card card-body gap-3" onSubmit={submit}>
        <div className="brand"><i className="bi bi-lightning-charge-fill" /> ENERGUARD</div>
        <h1>{title}</h1>
        <input className="form-control" type="email" placeholder="E-mail" aria-label="E-mail" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="form-control" type="password" placeholder={t('Hasło')} aria-label={t('Hasło')} required minLength="6" value={password} onChange={(e) => setPassword(e.target.value)} />
        {!supabase && <div className="alert alert-warning mb-0">{t('Konta nie są jeszcze włączone: brakuje kluczy Supabase w Vercel lub w pliku .env.')}</div>}
        {message && <div className="alert alert-warning mb-0">{message}</div>}
        <button className="btn btn-info" disabled={!supabase}>{title}</button>
        <button type="button" className="btn btn-link" onClick={() => setIsNew(!isNew)}>{other}</button>
        <button type="button" className="btn btn-outline-secondary" onClick={onDemo}>{t('Wypróbuj demo bez konta')}</button>
      </form>
    </div>
  );
}
