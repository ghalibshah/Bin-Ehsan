import { dbError, ok } from "@/lib/server/http"
import { LOOKUP_COLUMNS, toLookup } from "@/lib/server/mappers"
import { route } from "@/lib/server/route"
import type { Lookups } from "@/types/building"

export const dynamic = "force-dynamic"

/** GET /api/lookups - the payment methods and flat types that can be chosen. */
export const GET = route(async ({ supabase }) => {
  const [paymentMethods, flatTypes] = await Promise.all([
    supabase.from("payment_methods").select(LOOKUP_COLUMNS).eq("is_active", true).order("sort_order").order("label"),
    supabase.from("flat_types").select(LOOKUP_COLUMNS).eq("is_active", true).order("sort_order").order("label"),
  ])

  if (paymentMethods.error) throw dbError(paymentMethods.error)
  if (flatTypes.error) throw dbError(flatTypes.error)

  return ok<Lookups>({
    paymentMethods: (paymentMethods.data ?? []).map(toLookup),
    flatTypes: (flatTypes.data ?? []).map(toLookup),
  })
})
