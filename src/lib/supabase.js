import { AuthClient } from '@supabase/auth-js';
import { PostgrestClient } from '@supabase/postgrest-js';

// Set these in a .env file (see .env.example). Without them the site still works,
// saving everything in the browser only.
// .trim(): tolerate stray spaces/line breaks pasted into hosting settings.
const url = import.meta.env?.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim();

// A light client: only login (auth), the database (rest) and a thin file-storage wrapper. The app doesn't use realtime,
// or the full storage client, and leaving them out (the full
// @supabase/supabase-js bundles all of them) makes the first download much smaller on phones.
// Same settings and the same saved-login key as supabase-js, so nobody gets logged out.
function createLightClient(baseUrl, key) {
  const base = new URL(baseUrl);
  const auth = new AuthClient({
    url: new URL('auth/v1', base).href,
    headers: { Authorization: `Bearer ${key}`, apikey: key },
    storageKey: `sb-${base.hostname.split('.')[0]}-auth-token`,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'implicit',
  });
  // Database calls carry the member's login token when there is one (row-level security).
  const authedFetch = async (input, init) => {
    const { data } = await auth.getSession();
    const headers = new Headers(init?.headers);
    if (!headers.has('apikey')) headers.set('apikey', key);
    if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${data.session?.access_token ?? key}`);
    return fetch(input, { ...init, headers });
  };
  const rest = new PostgrestClient(new URL('rest/v1', base).href, { headers: {}, fetch: authedFetch });
  // Our own Edge Functions (e.g. paystack-checkout), called with the member's login.
  // Returns { data } or { error: message }.
  const invoke = async (name, body) => {
    try {
      const res = await authedFetch(new URL(`functions/v1/${name}`, base).href, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      });
      const json = await res.json().catch(() => ({}));
      return res.ok ? { data: json } : { error: json.error ?? `Error ${res.status}` };
    } catch {
      return { error: "Couldn't reach the server. Check your connection and try again." };
    }
  };
  // File storage (private progress photos): a thin wrapper over the Storage REST API, sent with the
  // member's login so the bucket's rules apply. path is relative to /storage/v1/.
  const storage = {
    request: (path, init) => authedFetch(new URL(`storage/v1/${path}`, base).href, init),
    absolute: (relative) => new URL(`storage/v1${relative.startsWith('/') ? '' : '/'}${relative}`, base).href,
  };
  return {
    auth,
    storage,
    from: (table) => rest.from(table),
    rpc: (fn, args, options) => rest.rpc(fn, args, options),
    functions: { invoke },
  };
}

export const supabase = url && anonKey ? createLightClient(url, anonKey) : null;
export const backendEnabled = supabase !== null;
