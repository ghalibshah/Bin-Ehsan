export interface SupabaseEnv {
  url: string
  anonKey: string
}

/**
 * Returns the Supabase connection settings, or null when .env.local has not
 * been filled in yet. The variables are referenced literally so Next.js can
 * inline them into the browser bundle.
 */
export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) return null
  return { url, anonKey }
}
