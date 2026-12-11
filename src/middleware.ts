import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { getSupabaseEnv } from "@/lib/supabase/env"

/**
 * Runs before every page and API request:
 * - refreshes the Supabase session cookie when it is about to expire
 * - sends signed-out visitors to /login (API calls get a 401 instead)
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isApi = pathname.startsWith("/api/")
  const isLogin = pathname === "/login"

  const env = getSupabaseEnv()
  if (!env) {
    // .env.local is not filled in yet. The login page explains what to do.
    if (isApi) {
      return apiError(503, "NOT_CONFIGURED", "Supabase is not configured on the server")
    }
    return isLogin ? NextResponse.next() : redirectTo(request, "/login")
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        // Pass the refreshed session on to the route handler...
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        // ...and back to the browser.
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  // Verifies the session token (and refreshes it if needed).
  const { data, error } = await supabase.auth.getClaims()
  const signedIn = !error && Boolean(data?.claims?.sub)

  if (!signedIn && !isLogin) {
    return isApi
      ? withSessionCookies(apiError(401, "UNAUTHENTICATED", "Sign in to continue"), response)
      : withSessionCookies(redirectTo(request, "/login"), response)
  }

  if (signedIn && isLogin) {
    return withSessionCookies(redirectTo(request, "/"), response)
  }

  return response
}

function redirectTo(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  url.search = ""
  return NextResponse.redirect(url)
}

function apiError(status: number, code: string, message: string) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } }
  )
}

/** Keeps any cookie changes made while checking the session. */
function withSessionCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie))
  return target
}

export const config = {
  matcher: [
    // Everything except Next.js internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
