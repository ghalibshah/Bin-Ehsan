import { z } from "zod"

/** Largest amount the numeric(14, 2) columns can hold. */
export const MAX_AMOUNT = 999_999_999_999.99

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6

function isRealDate(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    year >= 2000 &&
    year <= 2100 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export const id = (what: string) => z.uuid({ error: `${what} is missing or not valid` })

export const isUuid = (value: unknown): value is string => z.uuid().safeParse(value).success

/** A calendar date, YYYY-MM-DD. */
export const isoDate = (what = "Date") =>
  z
    .string({ error: `${what} is required` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${what} must look like 2026-01-31`)
    .refine(isRealDate, `${what} is not a valid date`)

/** A month, YYYY-MM. */
export const monthKey = (what = "Month") =>
  z
    .string({ error: `${what} is required` })
    .regex(/^(20\d{2}|2100)-(0[1-9]|1[0-2])$/, `${what} must look like 2026-01`)

/** Money that must be greater than zero. */
export const positiveAmount = (what = "Amount") =>
  z
    .number({ error: `${what} must be a number` })
    .positive(`${what} must be greater than 0`)
    .max(MAX_AMOUNT, `${what} is too large`)
    .refine(hasAtMostTwoDecimals, `${what} can have at most 2 decimal places`)

/** Money that may be zero. */
export const amountOrZero = (what = "Amount") =>
  z
    .number({ error: `${what} must be a number` })
    .min(0, `${what} cannot be negative`)
    .max(MAX_AMOUNT, `${what} is too large`)
    .refine(hasAtMostTwoDecimals, `${what} can have at most 2 decimal places`)

export const percent = z
  .number({ error: "Percent must be a number" })
  .gt(0, "Percent must be greater than 0")
  .max(100, "Percent cannot be more than 100")
  .refine(hasAtMostTwoDecimals, "Percent can have at most 2 decimal places")

/** Optional free text. undefined = not sent, null or "" = empty. */
export const notes = z
  .string({ error: "Notes must be text" })
  .trim()
  .max(1000, "Notes can be at most 1000 characters")
  .nullish()

/** A short name: trimmed, single spaces, 1-60 characters. */
export const label = (what = "Name") =>
  z
    .string({ error: `${what} is required` })
    .transform((value) => value.trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(1, `${what} is required`)
        .max(60, `${what} can be at most 60 characters`)
    )

export const hasAnyField = (value: Record<string, unknown>) =>
  Object.values(value).some((field) => field !== undefined)
