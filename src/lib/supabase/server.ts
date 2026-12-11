import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { getSupabaseEnv } from "./env"

/**
 * Supabase client for route handlers. It carries the signed-in user's session
 * from the request cookies, so every query runs under Row Level Security as
 * that user. Returns null when Supabase is not configured.
 */
export function createSupabaseServerClient() {
  const env = getSupabaseEnv()
  if (!env) return null

  const cookieStore = cookies()

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Cookies are read-only in some server contexts. The middleware
          // refreshes the session on every request, so this is safe to skip.
        }
      },
    },
  })
}

export type ServerSupabaseClient = NonNullable<ReturnType<typeof createSupabaseServerClient>>
