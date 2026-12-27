import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export default function CloudSync({ userId, online, data, onLoad, onPending, onError }) {
  const [ready, setReady] = useState(false);
  const snapshot = JSON.stringify(data);

  useEffect(() => {
    async function loadData() {
      const { data: row, error } = await supabase
        .from('user_state')
        .select('battery, devices, checks, language, theme')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) {
        onError(error.message);
        return;
      }
      const owner = localStorage.getItem('eg-owner');
      const unsaved = owner === userId && snapshot !== localStorage.getItem('eg-synced');
      // dane poprzedniej osoby nie mogą trafić na to konto
      if (owner && owner !== userId) {
        onLoad(null);
      }
      if (row && !unsaved) {
        onLoad(row);
      }
      localStorage.setItem('eg-owner', userId);
      setReady(true);
    }
    if (online && !ready) {
      loadData();
    }
  }, [online, ready]);

  useEffect(() => {
    if (!ready || snapshot === localStorage.getItem('eg-synced')) {
      onPending(false);
      return;
    }
    onPending(true);
    const timer = setTimeout(async () => {
      const row = { ...data, user_id: userId, updated_at: new Date().toISOString() };
      const { error } = await supabase.from('user_state').upsert(row);
      onError(error?.message ?? '');
      if (!error) {
        localStorage.setItem('eg-synced', snapshot);
        onPending(false);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [ready, online, snapshot]);

  return null;
}
