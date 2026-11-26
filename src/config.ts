/* Build-time configuration from Vite env vars (see .env.production). */
const env = import.meta.env || ({} as ImportMetaEnv);
export const config = {
  supabaseUrl: (env.VITE_SUPABASE_URL as string | undefined) || '',
  supabaseAnonKey: (env.VITE_SUPABASE_ANON_KEY as string | undefined) || '',
  /** 'mqtt' (public brokers, default) or 'supabase'. */
  transport: ((env.VITE_NET_TRANSPORT as string | undefined) || 'mqtt') as 'mqtt' | 'supabase'
};
