/* Supabase AuthService: passwordless e-mail magic link, session restore (persisted by supabase-js),
   display name from public.profiles. */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthService, User } from './auth';
import { errCode, errText } from '../backend/client';

/** Where the magic link returns to: the current page without query/hash. */
export function redirectUrl(loc: { origin: string; pathname: string }) { return loc.origin + loc.pathname; }
export const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

export class SupabaseAuth implements AuthService {
  private names = new Map<string, string>();
  constructor(private sb: SupabaseClient, private loc: { origin: string; pathname: string } = window.location) {}
  private async toUser(u: { id: string; email?: string } | null | undefined): Promise<User | null> {
    if (!u) return null;
    let name = this.names.get(u.id);
    if (!name) {
      const { data } = await this.sb.from('profiles').select('display_name').eq('id', u.id).maybeSingle();
      name = (data && (data as { display_name?: string }).display_name) || (u.email || '').split('@')[0];
      this.names.set(u.id, name);
    }
    return { id: u.id, email: u.email, name };
  }
  async getUser() {
    const { data } = await this.sb.auth.getSession();
    return this.toUser(data.session && data.session.user);
  }
  async signInWithEmail(email: string, displayName?: string) {
    if (!validEmail(email)) return { ok: false, error: 'Dat is geen geldig e-mailadres.' };
    const { error } = await this.sb.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectUrl(this.loc), shouldCreateUser: true, data: displayName ? { display_name: displayName } : undefined }
    });
    if (error) return { ok: false, error: /rate|seconds/i.test(error.message) ? 'Even wachten voor ge een nieuwe mail vraagt.' : errText(errCode(error)) };
    return { ok: true };
  }
  async signOut() { await this.sb.auth.signOut(); }
  onChange(cb: (user: User | null) => void) {
    const { data } = this.sb.auth.onAuthStateChange((_ev, session) => { void this.toUser(session && session.user).then(cb); });
    return () => data.subscription.unsubscribe();
  }
}
