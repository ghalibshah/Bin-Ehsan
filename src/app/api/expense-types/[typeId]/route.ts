import { typeItemHandlers } from "@/lib/server/type-handlers"

export const dynamic = "force-dynamic"

const handlers = typeItemHandlers("expense_types")

/** PATCH /api/expense-types/[typeId] - change a custom type. Body: { label?, icon?, color?, bgColor?, sortOrder? } */
export const PATCH = handlers.PATCH

/** DELETE /api/expense-types/[typeId] - remove a custom type. Existing expenses keep it. */
export const DELETE = handlers.DELETE
