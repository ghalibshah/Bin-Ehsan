import { NextResponse } from "next/server"

/** The one error shape every API route returns: { error: { code, message, details? } } */
export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: unknown
  }
}

/** Throw this anywhere inside a route handler to end the request with an error. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message)
    this.name = "HttpError"
  }
}

export const notFound = (what: string) => new HttpError(404, "NOT_FOUND", `${what} not found`)

// Financial data must never be cached by the browser or a proxy.
const NO_STORE = { "Cache-Control": "no-store" }

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE })
}

export function noContent() {
  return new NextResponse(null, { status: 204, headers: NO_STORE })
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) {
    const body: ApiErrorBody = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    }
    return NextResponse.json(body, { status: error.status, headers: NO_STORE })
  }

  console.error("Unhandled API error:", error)
  const body: ApiErrorBody = {
    error: { code: "INTERNAL", message: "Something went wrong. Please try again." },
  }
  return NextResponse.json(body, { status: 500, headers: NO_STORE })
}

interface DbErrorLike {
  code?: string
  message: string
}

interface DbErrorMessages {
  /** Shown when a unique rule is broken (duplicate). */
  unique?: string
  /** Shown when a referenced row does not exist. */
  reference?: string
  /** Shown when a check constraint rejects the values. */
  check?: string
}

/**
 * Turns a Postgres / PostgREST error into an HttpError with a message that is
 * safe to show. Raw database messages are only passed through for errors our
 * own SQL raises on purpose (P0001 / P0002).
 */
export function dbError(error: DbErrorLike, messages: DbErrorMessages = {}): HttpError {
  const code = error.code ?? ""

  switch (code) {
    case "23505":
      return new HttpError(409, "CONFLICT", messages.unique ?? "That already exists")
    case "23503":
      return new HttpError(
        422,
        "INVALID_REFERENCE",
        messages.reference ?? "One of the selected items no longer exists"
      )
    case "23514":
    case "23502":
      return new HttpError(422, "VALIDATION", messages.check ?? "Some values are not allowed")
    case "22P02":
    case "22003":
    case "22007":
    case "22008":
      return new HttpError(422, "VALIDATION", "Some values are not in the right format")
    case "P0001":
      return new HttpError(422, "RULE_VIOLATION", error.message)
    case "P0002":
      return new HttpError(404, "NOT_FOUND", error.message)
    case "PGRST116":
      return new HttpError(404, "NOT_FOUND", "Not found")
    case "42501":
      return new HttpError(403, "FORBIDDEN", "You are not allowed to do that")
  }

  if (code.startsWith("PGRST3")) {
    return new HttpError(401, "UNAUTHENTICATED", "Sign in to continue")
  }

  console.error("Database error:", error)
  return new HttpError(500, "INTERNAL", "Something went wrong. Please try again.")
}
