/* Who is logged in (set by the account UI). Read by the transport switch and the save/economy wiring. */
import type { User } from '../auth/auth';
export const session = { user: null as User | null, characterId: null as string | null, characterName: '' };
