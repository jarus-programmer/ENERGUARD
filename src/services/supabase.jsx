import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// bez kluczy w .env aplikacja działa lokalnie, bez kont
export let supabase = null;
if (url && key) {
  supabase = createClient(url, key);
}
