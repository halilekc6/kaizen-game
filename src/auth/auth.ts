/* Authentication boundary. LocalAuth is a no-op (anonymous, offline). A Supabase implementation can
   be installed with setAuthService() at boot. */
export interface User { id: string; email?: string; name?: string }

export interface AuthService {
  getUser(): Promise<User | null>;
  /** Passwordless e-mail sign-in (magic link / OTP). */
  signInWithEmail(email: string, displayName?: string): Promise<{ ok: boolean; error?: string }>;
  signOut(): Promise<void>;
  /** Subscribe to sign-in/out; returns an unsubscribe function. */
  onChange(cb: (user: User | null) => void): () => void;
}

export class LocalAuth implements AuthService {
  async getUser() { return null; }
  async signInWithEmail() { return { ok: false, error: 'Inloggen is nog niet beschikbaar.' }; }
  async signOut() { /* nothing to do */ }
  onChange() { return () => { /* nothing to unsubscribe */ }; }
}

export let auth: AuthService = new LocalAuth();
export function setAuthService(a: AuthService) { auth = a; }
