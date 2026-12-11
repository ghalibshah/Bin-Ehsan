import { entrySummaryHandler } from "@/lib/server/entry-handlers"

export const dynamic = "force-dynamic"

/** GET /api/buildings/[id]/incomes/summary - cards, 30-day trend and this month's breakdown by type. */
export const GET = entrySummaryHandler("incomes")
