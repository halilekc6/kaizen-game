/* Persistence boundary. LocalStore keeps the save in localStorage; a CloudStore (Supabase) can implement the
   same interface. load() returns the raw stored object (any version); save.ts migrates and validates it. */
import type { SaveState } from '../types';

export interface SaveStore {
  /** Raw saved object or null. May be an older save version. */
  load(): Promise<unknown | null>;
  save(state: SaveState): Promise<void>;
  clear(): Promise<void>;
}

export const SAVE_KEY = 'kaizen_rpg_v2';
const LEGACY_KEYS = ['kaizen_rpg_v1'];

export class LocalStore implements SaveStore {
  private read(k: string): unknown | null { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  async load() {
    const cur = this.read(SAVE_KEY); if (cur) return cur;
    for (const k of LEGACY_KEYS) { const old = this.read(k); if (old) return old; }
    return null;
  }
  /** Writes synchronously (safe in beforeunload), then resolves. */
  async save(state: SaveState) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ } }
  async clear() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
}

export let store: SaveStore = new LocalStore();
export function setSaveStore(s: SaveStore) { store = s; }
