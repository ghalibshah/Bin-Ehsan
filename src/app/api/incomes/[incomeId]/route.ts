import { entryItemHandlers } from "@/lib/server/entry-handlers"

export const dynamic = "force-dynamic"

const handlers = entryItemHandlers("incomes", "incomeId")

/**
 * PATCH /api/incomes/[incomeId] - Body: any of { amount, typeId, date, paymentMethodId, notes }
 * Incomes created from a rent payment return 409 RENT_LINKED.
 */
export const PATCH = handlers.PATCH

/** DELETE /api/incomes/[incomeId] - incomes created from a rent payment return 409 RENT_LINKED. */
export const DELETE = handlers.DELETE
