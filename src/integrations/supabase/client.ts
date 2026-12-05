import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const SUPABASE_URL = import.meta.env['VITE_SUPABASE_URL'] as string | undefined;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] as string | undefined;

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en el archivo .env');
}

// Las claves nuevas (sb_publishable_...) no son JWT: no deben ir como Bearer.
const supabaseFetch: typeof fetch = (input, init) => {
  const headers = new Headers(init?.headers);
  if (SUPABASE_PUBLISHABLE_KEY.startsWith('sb_') && headers.get('Authorization') === `Bearer ${SUPABASE_PUBLISHABLE_KEY}`) {
    headers.delete('Authorization');
  }
  headers.set('apikey', SUPABASE_PUBLISHABLE_KEY);
  return fetch(input, { ...init, headers });
};

// Uso: import { supabase } from "@/integrations/supabase/client";
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  global: { fetch: supabaseFetch },
  auth: { storage: localStorage, persistSession: true, autoRefreshToken: true },
});
