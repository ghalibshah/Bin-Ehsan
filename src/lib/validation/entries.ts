import { z } from "zod"
import { hasAnyField, id, isoDate, notes, positiveAmount } from "./common"

/** Body for creating an expense or an income. */
export const entryCreateSchema = z.object({
  amount: positiveAmount(),
  typeId: id("Type"),
  date: isoDate(),
  paymentMethodId: id("Payment method"),
  notes,
})

/** Body for changing an expense or an income. Only sent fields change. */
export const entryUpdateSchema = z
  .object({
    amount: positiveAmount().optional(),
    typeId: id("Type").optional(),
    date: isoDate().optional(),
    paymentMethodId: id("Payment method").optional(),
    notes,
  })
  .refine(hasAnyField, "Nothing to update")

/** Query string for listing expenses or incomes. */
export const entryListQuerySchema = z
  .object({
    from: isoDate("From").optional(),
    to: isoDate("To").optional(),
    typeId: id("Type").optional(),
    limit: z.coerce
      .number({ error: "Limit must be a number" })
      .int("Limit must be a whole number")
      .min(1, "Limit must be at least 1")
      .max(200, "Limit can be at most 200")
      .default(50),
    offset: z.coerce
      .number({ error: "Offset must be a number" })
      .int("Offset must be a whole number")
      .min(0, "Offset cannot be negative")
      .default(0),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, "From must be before To")

export type EntryCreateBody = z.output<typeof entryCreateSchema>
export type EntryUpdateBody = z.output<typeof entryUpdateSchema>
