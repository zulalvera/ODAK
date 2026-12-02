import { createClient } from '@supabase/supabase-js';

// Bu iki değer .env.production dosyasından gelir (README → "Hesap sistemi kurulumu").
// Publishable/anon anahtar herkese açık olabilir; verileri satır düzeyi güvenlik (RLS) korur.
const URL = import.meta.env.VITE_SUPABASE_URL || '';
const KEY = import.meta.env.VITE_SUPABASE_KEY || '';

export const supabase = URL && KEY
  ? createClient(URL, KEY, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export const accountsEnabled = !!supabase;
export const googleEnabled = import.meta.env.VITE_GOOGLE_LOGIN === '1';

// Giriş linklerinin döneceği adres (hash olmadan)
export const redirectUrl = () => `${location.origin}${import.meta.env.BASE_URL}`;
