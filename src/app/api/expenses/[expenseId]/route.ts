import { entryItemHandlers } from "@/lib/server/entry-handlers"

export const dynamic = "force-dynamic"

const handlers = entryItemHandlers("expenses", "expenseId")

/** PATCH /api/expenses/[expenseId] - Body: any of { amount, typeId, date, paymentMethodId, notes } */
export const PATCH = handlers.PATCH

/** DELETE /api/expenses/[expenseId] */
export const DELETE = handlers.DELETE
