import { dbError, ok } from "@/lib/server/http"
import { requireBuilding } from "@/lib/server/queries"
import { route } from "@/lib/server/route"
import type { ProfitOverview } from "@/types/building"

export const dynamic = "force-dynamic"

/**
 * GET /api/buildings/[id]/profit
 * Income, expenses and profit for this month and all time, plus this month's
 * profit split. The split amounts are 0 when the month is at a loss.
 */
export const GET = route<{ id: string }>(async ({ params, supabase }) => {
  const buildingId = await requireBuilding(supabase, params.id)
  const { data, error } = await supabase.rpc("profit_overview", { p_building_id: buildingId })
  if (error) throw dbError(error)
  return ok(data as ProfitOverview)
})
