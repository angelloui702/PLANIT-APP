import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || '';

// Normalize URL in case /rest/v1/ was pasted into the environment variable
export const SUPABASE_PROJECT_URL = rawUrl.replace(/\/rest\/v1\/?$/, '');

export const isSupabaseConfigured =
  Boolean(SUPABASE_PROJECT_URL) &&
  Boolean(rawKey) &&
  !rawKey.includes('YOUR_SUPABASE_PUBLISHABLE_KEY');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_PROJECT_URL, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
