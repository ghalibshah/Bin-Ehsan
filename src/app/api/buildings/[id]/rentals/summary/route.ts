import { dbError, ok } from "@/lib/server/http"
import { requireBuilding } from "@/lib/server/queries"
import { route } from "@/lib/server/route"
import type { RentalSummary } from "@/types/rental"

export const dynamic = "force-dynamic"

/** GET /api/buildings/[id]/rentals/summary - occupancy and this month's rent collection. */
export const GET = route<{ id: string }>(async ({ params, supabase }) => {
  const buildingId = await requireBuilding(supabase, params.id)
  const { data, error } = await supabase.rpc("rental_summary", { p_building_id: buildingId })
  if (error) throw dbError(error)
  return ok(data as RentalSummary)
})
