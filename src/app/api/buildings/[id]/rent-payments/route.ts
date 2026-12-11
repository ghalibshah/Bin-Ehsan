import { dbError, ok } from "@/lib/server/http"
import { RENT_PAYMENT_COLUMNS, toRentPayment, type RentPaymentRow } from "@/lib/server/mappers"
import { requireBuilding } from "@/lib/server/queries"
import { parseQuery, route } from "@/lib/server/route"
import { rentPaymentListQuerySchema } from "@/lib/validation/rental"

export const dynamic = "force-dynamic"

// 1000 rows is several years of history for a building of this size.
const MAX_ROWS = 1000

/**
 * GET /api/buildings/[id]/rent-payments?flatId&from&to
 * Rent payments of the building's flats, newest month first.
 * from / to are months (YYYY-MM).
 */
export const GET = route<{ id: string }>(async ({ request, params, supabase }) => {
  const query = parseQuery(request, rentPaymentListQuerySchema)
  const buildingId = await requireBuilding(supabase, params.id)

  let builder = supabase
    .from("rent_payments")
    .select(`${RENT_PAYMENT_COLUMNS}, flats!inner(building_id)`)
    .eq("flats.building_id", buildingId)

  if (query.flatId) builder = builder.eq("flat_id", query.flatId)
  if (query.from) builder = builder.gte("month", `${query.from}-01`)
  if (query.to) builder = builder.lte("month", `${query.to}-01`)

  const { data, error } = await builder.order("month", { ascending: false }).limit(MAX_ROWS)
  if (error) throw dbError(error)

  return ok(((data ?? []) as unknown as RentPaymentRow[]).map(toRentPayment))
})
