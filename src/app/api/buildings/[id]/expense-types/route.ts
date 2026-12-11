import { typeCollectionHandlers } from "@/lib/server/type-handlers"

export const dynamic = "force-dynamic"

const handlers = typeCollectionHandlers("expense_types")

/** GET /api/buildings/[id]/expense-types - shared types plus this building's custom types. */
export const GET = handlers.GET

/** POST /api/buildings/[id]/expense-types - add a custom expense type. Body: { label, icon?, color?, bgColor? } */
export const POST = handlers.POST
