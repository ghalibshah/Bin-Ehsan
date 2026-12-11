import type { ServerSupabaseClient } from "@/lib/supabase/server"
import { dbError, noContent, notFound, ok } from "@/lib/server/http"
import { getFlat, requireActiveLookup } from "@/lib/server/queries"
import { parseBody, pathId, route } from "@/lib/server/route"
import { flatUpdateSchema } from "@/lib/validation/rental"

export const dynamic = "force-dynamic"

async function findCurrentFlat(supabase: ServerSupabaseClient, flatId: string) {
  const { data, error } = await supabase
    .from("flats")
    .select("id, building_id, flat_number, archived_at")
    .eq("id", flatId)
    .maybeSingle()
  if (error) throw dbError(error)
  if (!data || data.archived_at) throw notFound("Flat")
  return data as { id: string; building_id: string; flat_number: string }
}

/**
 * PATCH /api/flats/[flatId]
 * Body: any of { flatNumber, floor, flatTypeId, monthlyRent, tenantName, tenantPhone, isOccupied }
 * Changing the rent does not change what was due for months already recorded.
 */
export const PATCH = route<{ flatId: string }>(async ({ request, params, supabase }) => {
  const flatId = pathId(params.flatId, "Flat")
  const body = await parseBody(request, flatUpdateSchema)
  const existing = await findCurrentFlat(supabase, flatId)

  if (body.flatTypeId !== undefined) {
    await requireActiveLookup(supabase, "flat_types", body.flatTypeId, "flat type")
  }

  const changes: Record<string, unknown> = {}
  if (body.flatNumber !== undefined) changes.flat_number = body.flatNumber
  if (body.floor !== undefined) changes.floor = body.floor
  if (body.flatTypeId !== undefined) changes.flat_type_id = body.flatTypeId
  if (body.monthlyRent !== undefined) changes.monthly_rent = body.monthlyRent
  if (body.tenantPhone !== undefined) changes.tenant_phone = body.tenantPhone || null
  if (body.tenantName !== undefined) {
    const tenantName = body.tenantName || null
    changes.tenant_name = tenantName
    // A flat counts as occupied when it has a tenant name, unless told otherwise.
    changes.is_occupied = tenantName !== null
  }
  if (body.isOccupied !== undefined) changes.is_occupied = body.isOccupied

  const { error } = await supabase.from("flats").update(changes).eq("id", flatId)
  if (error) {
    throw dbError(error, {
      unique: `Flat ${body.flatNumber ?? existing.flat_number} already exists in this building`,
    })
  }

  return ok(await getFlat(supabase, existing.building_id, flatId))
})

/**
 * DELETE /api/flats/[flatId]
 * The flat is archived, not erased: it disappears from the app but its rent
 * payments and the income they produced stay in the records.
 */
export const DELETE = route<{ flatId: string }>(async ({ params, supabase }) => {
  const flatId = pathId(params.flatId, "Flat")
  await findCurrentFlat(supabase, flatId)

  const { error } = await supabase
    .from("flats")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", flatId)
  if (error) throw dbError(error)
  return noContent()
})
