import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.warn('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY in .env');
}

// Login is done against the "users" table (like the Flutter app), not Supabase Auth,
// so we do not need Supabase's session handling.
export const supabase = createClient(url || 'http://missing.invalid', key || 'missing', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
