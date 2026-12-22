import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const configuredAppUrl = (import.meta.env.VITE_APP_URL as string | undefined)?.trim() ?? '';

/**
 * Only public browser keys (URL + anon key) are read here.
 * NEVER expose or reference service_role in frontend code.
 */
export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1' || lower === '[::1]';
}

/**
 * Returns the redirect URL used strictly for password recovery links.
 * Uses the real current browser origin (e.g. http://localhost:3000 in local dev).
 */
export function getPasswordResetRedirectUrl(): string | undefined {
  if (typeof window !== 'undefined' && isValidHttpUrl(window.location.origin)) {
    const currentUrl = new URL(window.location.origin);
    if (!isLocalHostname(currentUrl.hostname)) {
      return currentUrl.origin;
    }
  }

  if (configuredAppUrl && isValidHttpUrl(configuredAppUrl)) {
    const appUrl = new URL(configuredAppUrl);
    if (!isLocalHostname(appUrl.hostname)) {
      return appUrl.origin;
    }
  }

  if (typeof window !== 'undefined' && isValidHttpUrl(window.location.origin)) {
    return new URL(window.location.origin).origin;
  }

  return undefined;
}

export const isSupabaseConfigured =
  Boolean(supabaseUrl) && Boolean(supabaseAnonKey) && isValidHttpUrl(supabaseUrl);

export const supabaseConfigError: string | null = isSupabaseConfigured
  ? null
  : 'Variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY absentes ou invalides dans la configuration.';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
