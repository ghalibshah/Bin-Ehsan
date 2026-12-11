import type { NextRequest, NextResponse } from "next/server"
import type { z } from "zod"
import { createSupabaseServerClient, type ServerSupabaseClient } from "@/lib/supabase/server"
import { isUuid } from "@/lib/validation/common"
import { HttpError, errorResponse, notFound } from "./http"

export interface RouteArgs<P> {
  request: NextRequest
  params: P
  /** Supabase client acting as the signed-in user (Row Level Security applies). */
  supabase: ServerSupabaseClient
  userId: string
}

/**
 * Wraps a route handler so every endpoint behaves the same way:
 * - 503 when Supabase is not configured
 * - 401 when nobody is signed in (checked again here, not only in middleware)
 * - thrown errors become { error: { code, message } } responses
 */
export function route<P extends Record<string, string> = Record<string, never>>(
  handler: (args: RouteArgs<P>) => Promise<NextResponse>
) {
  return async (request: NextRequest, context: { params: P }): Promise<NextResponse> => {
    try {
      const supabase = createSupabaseServerClient()
      if (!supabase) {
        throw new HttpError(503, "NOT_CONFIGURED", "Supabase is not configured on the server")
      }

      const { data, error } = await supabase.auth.getClaims()
      const userId = data?.claims?.sub
      if (error || !userId) {
        throw new HttpError(401, "UNAUTHENTICATED", "Sign in to continue")
      }

      return await handler({
        request,
        params: context?.params ?? ({} as P),
        supabase,
        userId,
      })
    } catch (error) {
      return errorResponse(error)
    }
  }
}

/** Validates a value with a zod schema, or ends the request with a 422. */
export function validate<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value)
  if (result.success) return result.data

  const details = result.error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }))
  throw new HttpError(422, "VALIDATION", details[0]?.message ?? "Invalid input", details)
}

/** Reads and validates a JSON request body. */
export async function parseBody<S extends z.ZodType>(request: NextRequest, schema: S): Promise<z.output<S>> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    throw new HttpError(400, "INVALID_JSON", "The request body is not valid JSON")
  }
  return validate(schema, raw)
}

/** Validates the query string. */
export function parseQuery<S extends z.ZodType>(request: NextRequest, schema: S): z.output<S> {
  return validate(schema, Object.fromEntries(request.nextUrl.searchParams))
}

/** An id from the URL. Anything that is not a UUID cannot exist, so it is a 404. */
export function pathId(value: string | undefined, what: string): string {
  if (!isUuid(value)) throw notFound(what)
  return value
}
