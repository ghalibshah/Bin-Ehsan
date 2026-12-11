import { createBrowserClient } from "@supabase/ssr"
import { getSupabaseEnv } from "./env"

/**
 * Supabase client for the browser. Used only for signing in and out; all data
 * goes through the /api routes. Returns null when Supabase is not configured.
 */
export function createSupabaseBrowserClient() {
  const env = getSupabaseEnv()
  if (!env) return null
  return createBrowserClient(env.url, env.anonKey)
}
