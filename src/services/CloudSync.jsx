import { useEffect, useState } from 'react';
import * as demo from '../data/demoData';
import { supabase } from './supabase';

export default function CloudSync({ userId, online, battery, devices, setBattery, setDevices, onPending }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function loadData() {
      const { data: row, error } = await supabase.from('user_data').select('battery, devices').eq('user_id', userId).maybeSingle();
      if (error) {
        return;
      }
      const owner = localStorage.getItem('eg-owner');
      const local = JSON.stringify({ battery, devices });
      const unsaved = owner === userId && local !== localStorage.getItem('eg-synced');

      if (row && !unsaved) {
        setBattery(row.battery);
        setDevices(row.devices);
      }
      if (!row && owner && owner !== userId) {
        // nowe konto nie dostaje danych poprzedniej osoby
        setBattery(demo.battery);
        setDevices(demo.devices);
      }
      localStorage.setItem('eg-owner', userId);
      setReady(true);
    }
    if (online && !ready) {
      loadData();
    }
  }, [online, ready]);

  useEffect(() => {
    const snapshot = JSON.stringify({ battery, devices });
    if (!ready || snapshot === localStorage.getItem('eg-synced')) {
      onPending(false);
      return;
    }
    onPending(true);
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('user_data').upsert({ user_id: userId, battery, devices });
      if (!error) {
        localStorage.setItem('eg-synced', snapshot);
        onPending(false);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [ready, online, battery, devices]);

  return null;
}
