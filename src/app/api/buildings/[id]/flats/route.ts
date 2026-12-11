import { dbError, ok } from "@/lib/server/http"
import { getFlat, listFlats, requireActiveLookup, requireBuilding } from "@/lib/server/queries"
import { parseBody, route } from "@/lib/server/route"
import { flatCreateSchema } from "@/lib/validation/rental"

export const dynamic = "force-dynamic"

/** GET /api/buildings/[id]/flats - current flats with this month's rent status and what is due. */
export const GET = route<{ id: string }>(async ({ params, supabase }) => {
  const buildingId = await requireBuilding(supabase, params.id)
  return ok(await listFlats(supabase, buildingId))
})

/**
 * POST /api/buildings/[id]/flats
 * Body: { flatNumber, floor, flatTypeId, monthlyRent, tenantName?, tenantPhone?, isOccupied? }
 * A flat counts as occupied when it has a tenant name, unless isOccupied is sent.
 */
export const POST = route<{ id: string }>(async ({ request, params, supabase }) => {
  const body = await parseBody(request, flatCreateSchema)
  const buildingId = await requireBuilding(supabase, params.id)
  await requireActiveLookup(supabase, "flat_types", body.flatTypeId, "flat type")

  const tenantName = body.tenantName || null

  const { data, error } = await supabase
    .from("flats")
    .insert({
      building_id: buildingId,
      flat_number: body.flatNumber,
      floor: body.floor,
      flat_type_id: body.flatTypeId,
      monthly_rent: body.monthlyRent,
      tenant_name: tenantName,
      tenant_phone: body.tenantPhone || null,
      is_occupied: body.isOccupied ?? tenantName !== null,
    })
    .select("id")
    .single()

  if (error) {
    throw dbError(error, { unique: `Flat ${body.flatNumber} already exists in this building` })
  }

  return ok(await getFlat(supabase, buildingId, data.id), 201)
})
