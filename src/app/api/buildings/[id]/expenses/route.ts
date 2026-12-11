import { entryCollectionHandlers } from "@/lib/server/entry-handlers"

export const dynamic = "force-dynamic"

const handlers = entryCollectionHandlers("expenses")

/** GET /api/buildings/[id]/expenses?from&to&typeId&limit&offset - newest first. Returns { data, total }. */
export const GET = handlers.GET

/** POST /api/buildings/[id]/expenses - Body: { amount, typeId, date, paymentMethodId, notes? } */
export const POST = handlers.POST
