/* Lazy Supabase client (one per page). Loaded on demand so guests/tests never pull the library. */
import { config } from '../config';
import type { SupabaseClient } from '@supabase/supabase-js';

let client: Promise<SupabaseClient | null> | null = null;
/** Shared client, or null when not configured or the library cannot load. */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!client) {
    client = (async () => {
      if (!config.supabaseUrl || !config.supabaseAnonKey || /REPLACE/.test(config.supabaseAnonKey)) return null;
      try {
        const { createClient } = await import('@supabase/supabase-js');
        return createClient(config.supabaseUrl, config.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
      } catch (e) { console.warn('supabase unavailable', e); return null; }
    })();
  }
  return client;
}
/** Tests: inject a fake client. */
export function setSupabase(c: SupabaseClient | null) { client = Promise.resolve(c); }

/** Stable error code from a PostgREST/RPC error (server raises message = code). */
export function errCode(e: unknown): string {
  const m = e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e || '');
  return /^[a-z_]+$/.test(m) ? m : (/fetch|network|Failed to|timeout/i.test(m) ? 'offline' : 'error');
}

/** Call an RPC; throws {message: code} on error. */
export async function rpc<T = any>(sb: SupabaseClient, fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw { message: errCode(error) };
  return data as T;
}

/** Informal Flemish text for server error codes. */
export const ERR_NL: Record<string, string> = {
  offline: 'Geen verbinding met de server.', not_authenticated: 'Ge zijt niet ingelogd.', rate_limited: 'Rustig aan, probeer zo opnieuw.',
  invalid_name: 'Naam: 3-16 letters of cijfers.', name_taken: 'Die naam is al bezet.', slot_taken: 'Dat slot is al bezet.',
  character_not_found: 'Personage niet gevonden.', room_not_found: 'Die code bestaat niet (meer).', room_full: 'Die groep is vol (max 4).',
  invalid_code: 'Ongeldige code.', not_enough_gold: 'Ge hebt niet genoeg goud.', bag_full: 'Uw tas zit vol.', bank_full: 'Uw bank zit vol.',
  error: 'Er ging iets mis.'
};
export const errText = (code: string) => ERR_NL[code] || ERR_NL.error;
