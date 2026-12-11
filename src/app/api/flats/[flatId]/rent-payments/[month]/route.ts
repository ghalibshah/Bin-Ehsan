import { HttpError, dbError, notFound, ok } from "@/lib/server/http"
import { RENT_PAYMENT_COLUMNS, toRentPayment, type RentPaymentRow } from "@/lib/server/mappers"
import { requireActiveLookup } from "@/lib/server/queries"
import { parseBody, pathId, route, validate } from "@/lib/server/route"
import { rentMonthSchema, rentPaymentSchema } from "@/lib/validation/rental"

export const dynamic = "force-dynamic"

/**
 * PUT /api/flats/[flatId]/rent-payments/[month]   (month = YYYY-MM)
 * Body: { status, amount, paymentMethodId?, paidDate?, notes? }
 *
 * Creates the flat's rent record for that month, or updates it if it exists.
 * - paid / partial: amount > 0 and a payment method are required
 * - pending / overdue: amount must be 0
 * The matching Rental income entry is created, updated or removed by the
 * database in the same transaction.
 */
export const PUT = route<{ flatId: string; month: string }>(async ({ request, params, supabase }) => {
  const flatId = pathId(params.flatId, "Flat")
  const month = validate(rentMonthSchema, params.month)
  const body = await parseBody(request, rentPaymentSchema)
  const monthStart = `${month}-01`

  const [flatResult, existingResult] = await Promise.all([
    supabase.from("flats").select("id, monthly_rent, archived_at").eq("id", flatId).maybeSingle(),
    supabase.from("rent_payments").select("rent_due").eq("flat_id", flatId).eq("month", monthStart).maybeSingle(),
  ])
  if (flatResult.error) throw dbError(flatResult.error)
  if (existingResult.error) throw dbError(existingResult.error)

  const flat = flatResult.data
  if (!flat || flat.archived_at) throw notFound("Flat")

  const received = body.status === "paid" || body.status === "partial"

  // The rent due is fixed when the month is first recorded.
  const rentDue = Number(existingResult.data?.rent_due ?? flat.monthly_rent)
  if (body.status === "partial" && body.amount >= rentDue) {
    const message = `A partial payment must be less than the rent due (${rentDue}). Choose Paid if the full rent was received`
    throw new HttpError(422, "VALIDATION", message, [{ field: "amount", message }])
  }

  if (received && body.paymentMethodId) {
    await requireActiveLookup(supabase, "payment_methods", body.paymentMethodId, "payment method")
  }

  const { data: paymentId, error: recordError } = await supabase.rpc("record_rent_payment", {
    p_flat_id: flatId,
    p_month: monthStart,
    p_status: body.status,
    p_amount: body.amount,
    p_payment_method_id: received ? body.paymentMethodId ?? null : null,
    p_paid_date: received ? body.paidDate ?? null : null,
    p_notes: body.notes || null,
  })
  if (recordError) {
    throw dbError(recordError, { check: "The amount does not fit the chosen payment status" })
  }

  const { data, error } = await supabase
    .from("rent_payments")
    .select(RENT_PAYMENT_COLUMNS)
    .eq("id", paymentId)
    .single()
  if (error) throw dbError(error)

  return ok(toRentPayment(data as unknown as RentPaymentRow))
})
