import type { ServerSupabaseClient } from "@/lib/supabase/server"
import type { Flat } from "@/types/rental"
import { HttpError, dbError, notFound } from "./http"
import { pathId } from "./route"

/** Confirms the building in the URL exists and returns its id. */
export async function requireBuilding(supabase: ServerSupabaseClient, rawId: string | undefined): Promise<string> {
  const buildingId = pathId(rawId, "Building")
  const { data, error } = await supabase.from("buildings").select("id").eq("id", buildingId).maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw notFound("Building")
  return buildingId
}

/** Confirms a payment method or flat type exists and can still be chosen. */
export async function requireActiveLookup(
  supabase: ServerSupabaseClient,
  table: "payment_methods" | "flat_types",
  id: string,
  what: string
): Promise<void> {
  const { data, error } = await supabase.from(table).select("id, is_active").eq("id", id).maybeSingle()
  if (error) throw dbError(error)
  if (!data) {
    throw new HttpError(422, "INVALID_REFERENCE", `Choose a ${what} from the list`)
  }
  if (!data.is_active) {
    throw new HttpError(422, "INVALID_REFERENCE", `That ${what} is no longer available. Choose another one`)
  }
}

/**
 * Confirms an expense / income type can be used for a new entry in this
 * building: it exists, is shared or belongs to the building, and is not removed.
 */
export async function requireUsableType(
  supabase: ServerSupabaseClient,
  table: "expense_types" | "income_types",
  typeId: string,
  buildingId: string
): Promise<void> {
  const { data, error } = await supabase
    .from(table)
    .select("id, building_id, is_active")
    .eq("id", typeId)
    .maybeSingle()
  if (error) throw dbError(error)
  if (!data || (data.building_id !== null && data.building_id !== buildingId)) {
    throw new HttpError(422, "INVALID_REFERENCE", "Choose a type from the list")
  }
  if (!data.is_active) {
    throw new HttpError(422, "INVALID_REFERENCE", "That type has been removed. Choose another one")
  }
}

/** All current flats of a building with their rent position. */
export async function listFlats(supabase: ServerSupabaseClient, buildingId: string): Promise<Flat[]> {
  const { data, error } = await supabase.rpc("flats_with_rent", { p_building_id: buildingId })
  if (error) throw dbError(error)
  return (data ?? []) as Flat[]
}

/** One current flat with its rent position. */
export async function getFlat(supabase: ServerSupabaseClient, buildingId: string, flatId: string): Promise<Flat> {
  const flat = (await listFlats(supabase, buildingId)).find((item) => item.id === flatId)
  if (!flat) throw notFound("Flat")
  return flat
}
