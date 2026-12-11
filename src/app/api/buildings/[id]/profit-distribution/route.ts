import type { ServerSupabaseClient } from "@/lib/supabase/server"
import { dbError, ok } from "@/lib/server/http"
import { DISTRIBUTION_COLUMNS, toDistributionRule, type DistributionRow } from "@/lib/server/mappers"
import { requireBuilding } from "@/lib/server/queries"
import { parseBody, route } from "@/lib/server/route"
import { profitDistributionSchema } from "@/lib/validation/profit"
import type { ProfitDistribution } from "@/types/building"

export const dynamic = "force-dynamic"

async function loadDistribution(supabase: ServerSupabaseClient, buildingId: string): Promise<ProfitDistribution> {
  const { data, error } = await supabase
    .from("profit_distribution_rules")
    .select(`${DISTRIBUTION_COLUMNS}, building_id`)
    .or(`building_id.is.null,building_id.eq.${buildingId}`)
    .order("sort_order")
    .order("label")
  if (error) throw dbError(error)

  const rows = (data ?? []) as unknown as (DistributionRow & { building_id: string | null })[]
  const own = rows.filter((row) => row.building_id === buildingId)
  const isCustom = own.length > 0

  return {
    isCustom,
    rules: (isCustom ? own : rows.filter((row) => row.building_id === null)).map(toDistributionRule),
  }
}

/** GET /api/buildings/[id]/profit-distribution - the split in use, and whether it is the building's own. */
export const GET = route<{ id: string }>(async ({ params, supabase }) => {
  const buildingId = await requireBuilding(supabase, params.id)
  return ok(await loadDistribution(supabase, buildingId))
})

/**
 * PUT /api/buildings/[id]/profit-distribution
 * Body: { rules: [{ label, percent }, ...] } - percentages must total 100.
 * Send { rules: [] } to go back to the default split.
 */
export const PUT = route<{ id: string }>(async ({ request, params, supabase }) => {
  const body = await parseBody(request, profitDistributionSchema)
  const buildingId = await requireBuilding(supabase, params.id)

  const { error } = await supabase.rpc("set_profit_distribution", {
    p_building_id: buildingId,
    p_rules: body.rules,
  })
  if (error) throw dbError(error)

  return ok(await loadDistribution(supabase, buildingId))
})
