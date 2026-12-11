import { z } from "zod"
import { amountOrZero, hasAnyField, id, isoDate, monthKey, notes } from "./common"

const flatNumber = z
  .string({ error: "Flat number is required" })
  .trim()
  .min(1, "Flat number is required")
  .max(20, "Flat number can be at most 20 characters")

const floor = z
  .number({ error: "Floor must be a number" })
  .int("Floor must be a whole number")
  .min(0, "Floor cannot be negative")
  .max(200, "Floor is too high")

/** Optional text. undefined = not sent, null or "" = empty. */
const optionalText = (what: string, max: number) =>
  z
    .string({ error: `${what} must be text` })
    .trim()
    .max(max, `${what} can be at most ${max} characters`)
    .nullish()

const flatFields = {
  flatNumber,
  floor,
  flatTypeId: id("Flat type"),
  monthlyRent: amountOrZero("Monthly rent"),
  tenantName: optionalText("Tenant name", 120),
  tenantPhone: optionalText("Tenant phone", 30),
  /** Defaults to "has a tenant name" when not sent. */
  isOccupied: z.boolean({ error: "Occupied must be true or false" }).optional(),
}

/** Body for adding a flat. */
export const flatCreateSchema = z.object(flatFields)

/** Body for changing a flat. Only sent fields change. */
export const flatUpdateSchema = z
  .object({
    flatNumber: flatFields.flatNumber.optional(),
    floor: flatFields.floor.optional(),
    flatTypeId: flatFields.flatTypeId.optional(),
    monthlyRent: flatFields.monthlyRent.optional(),
    tenantName: flatFields.tenantName,
    tenantPhone: flatFields.tenantPhone,
    isOccupied: flatFields.isOccupied,
  })
  .refine(hasAnyField, "Nothing to update")

export const RENT_STATUS_VALUES = ["paid", "pending", "overdue", "partial"] as const

/** Body for recording (creating or updating) one flat's rent for one month. */
export const rentPaymentSchema = z
  .object({
    status: z.enum(RENT_STATUS_VALUES, { error: "Choose a payment status" }),
    amount: amountOrZero("Amount received"),
    paymentMethodId: id("Payment method").nullish(),
    paidDate: isoDate("Paid date").nullish(),
    notes,
  })
  .superRefine((value, ctx) => {
    const received = value.status === "paid" || value.status === "partial"

    if (received && value.amount <= 0) {
      ctx.addIssue({ code: "custom", path: ["amount"], message: "Enter the amount received" })
    }
    if (received && !value.paymentMethodId) {
      ctx.addIssue({ code: "custom", path: ["paymentMethodId"], message: "Choose a payment method" })
    }
    if (!received && value.amount !== 0) {
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Pending and overdue rent has no amount. Choose Partial if part of the rent was received",
      })
    }
  })

/** Query string for listing a building's rent payments. */
export const rentPaymentListQuerySchema = z
  .object({
    flatId: id("Flat").optional(),
    from: monthKey("From").optional(),
    to: monthKey("To").optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, "From must be before To")

export const rentMonthSchema = monthKey("Month")
