import { typeCollectionHandlers } from "@/lib/server/type-handlers"

export const dynamic = "force-dynamic"

const handlers = typeCollectionHandlers("income_types")

/** GET /api/buildings/[id]/income-types - shared types plus this building's custom types. */
export const GET = handlers.GET

/** POST /api/buildings/[id]/income-types - add a custom income type. Body: { label, icon?, color?, bgColor? } */
export const POST = handlers.POST
