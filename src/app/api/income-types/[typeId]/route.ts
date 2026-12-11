import { typeItemHandlers } from "@/lib/server/type-handlers"

export const dynamic = "force-dynamic"

const handlers = typeItemHandlers("income_types")

/** PATCH /api/income-types/[typeId] - change a custom type. Body: { label?, icon?, color?, bgColor?, sortOrder? } */
export const PATCH = handlers.PATCH

/** DELETE /api/income-types/[typeId] - remove a custom type. Existing incomes keep it. */
export const DELETE = handlers.DELETE
