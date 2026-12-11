import { dbError, ok } from "@/lib/server/http"
import { route } from "@/lib/server/route"
import type { Building } from "@/types/building"

export const dynamic = "force-dynamic"

/** GET /api/buildings - every building with its current number of flats. */
export const GET = route(async ({ supabase }) => {
  const { data, error } = await supabase.rpc("list_buildings")
  if (error) throw dbError(error)
  return ok((data ?? []) as Building[])
})
