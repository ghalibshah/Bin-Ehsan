import type { ServerSupabaseClient } from "@/lib/supabase/server"
import type { EntrySummary, Page } from "@/types/common"
import type { Expense } from "@/types/expense"
import type { Income } from "@/types/income"
import { entryCreateSchema, entryListQuerySchema, entryUpdateSchema } from "@/lib/validation/entries"
import { HttpError, dbError, noContent, notFound, ok } from "./http"
import {
  EXPENSE_COLUMNS,
  INCOME_COLUMNS,
  toExpense,
  toIncome,
  type ExpenseRow,
  type IncomeRow,
} from "./mappers"
import { requireActiveLookup, requireBuilding, requireUsableType } from "./queries"
import { parseBody, parseQuery, pathId, route } from "./route"

/**
 * Expenses and incomes are the same kind of record (amount, type, date,
 * payment method, notes), so both sets of endpoints are built from here.
 */
type EntryKind = "expenses" | "incomes"

const CONFIG = {
  expenses: {
    noun: "Expense",
    typeTable: "expense_types",
    typeColumn: "expense_type_id",
    dateColumn: "expense_date",
    summaryFunction: "expense_summary",
    columns: EXPENSE_COLUMNS,
    map: (row: unknown): Expense | Income => toExpense(row as ExpenseRow),
  },
  incomes: {
    noun: "Income",
    typeTable: "income_types",
    typeColumn: "income_type_id",
    dateColumn: "income_date",
    summaryFunction: "income_summary",
    columns: INCOME_COLUMNS,
    map: (row: unknown): Expense | Income => toIncome(row as IncomeRow),
  },
} as const

const rentLinked = () =>
  new HttpError(409, "RENT_LINKED", "This income comes from a rent payment. Change it on the Rental page.")

/** GET (list) and POST (create) for /api/buildings/[id]/expenses|incomes */
export function entryCollectionHandlers(kind: EntryKind) {
  const cfg = CONFIG[kind]

  const GET = route<{ id: string }>(async ({ request, params, supabase }) => {
    const query = parseQuery(request, entryListQuerySchema)
    const buildingId = await requireBuilding(supabase, params.id)

    const filtered = (select: string, options?: { count: "exact"; head?: boolean }) => {
      let builder = supabase.from(kind).select(select, options).eq("building_id", buildingId)
      if (query.from) builder = builder.gte(cfg.dateColumn, query.from)
      if (query.to) builder = builder.lte(cfg.dateColumn, query.to)
      if (query.typeId) builder = builder.eq(cfg.typeColumn, query.typeId)
      return builder
    }

    const { data, error, count } = await filtered(cfg.columns, { count: "exact" })
      .order(cfg.dateColumn, { ascending: false })
      .order("created_at", { ascending: false })
      .range(query.offset, query.offset + query.limit - 1)

    if (error) {
      // Asking for a page past the end is not an error for the caller.
      if (error.code === "PGRST103") {
        const { count: total, error: countError } = await filtered("id", { count: "exact", head: true })
        if (countError) throw dbError(countError)
        return ok<Page<Expense | Income>>({ data: [], total: total ?? 0 })
      }
      throw dbError(error)
    }

    return ok<Page<Expense | Income>>({
      data: (data ?? []).map(cfg.map),
      total: count ?? 0,
    })
  })

  const POST = route<{ id: string }>(async ({ request, params, supabase }) => {
    const body = await parseBody(request, entryCreateSchema)
    const buildingId = await requireBuilding(supabase, params.id)

    await Promise.all([
      requireUsableType(supabase, cfg.typeTable, body.typeId, buildingId),
      requireActiveLookup(supabase, "payment_methods", body.paymentMethodId, "payment method"),
    ])

    const { data, error } = await supabase
      .from(kind)
      .insert({
        building_id: buildingId,
        [cfg.typeColumn]: body.typeId,
        amount: body.amount,
        [cfg.dateColumn]: body.date,
        payment_method_id: body.paymentMethodId,
        notes: body.notes || null,
      })
      .select(cfg.columns)
      .single()

    if (error) throw dbError(error)
    return ok(cfg.map(data), 201)
  })

  return { GET, POST }
}

/** GET for /api/buildings/[id]/expenses|incomes/summary */
export function entrySummaryHandler(kind: EntryKind) {
  const cfg = CONFIG[kind]

  return route<{ id: string }>(async ({ params, supabase }) => {
    const buildingId = await requireBuilding(supabase, params.id)
    const { data, error } = await supabase.rpc(cfg.summaryFunction, { p_building_id: buildingId })
    if (error) throw dbError(error)
    return ok(data as EntrySummary)
  })
}

async function findEntry(supabase: ServerSupabaseClient, kind: EntryKind, id: string) {
  const columns = kind === "incomes" ? "id, building_id, rent_payment_id" : "id, building_id"
  const { data, error } = await supabase.from(kind).select(columns).eq("id", id).maybeSingle()
  if (error) throw dbError(error)
  if (!data) throw notFound(CONFIG[kind].noun)

  const entry = data as unknown as { id: string; building_id: string; rent_payment_id?: string | null }
  if (entry.rent_payment_id) throw rentLinked()
  return entry
}

/** PATCH (change) and DELETE for /api/expenses/[expenseId] and /api/incomes/[incomeId] */
export function entryItemHandlers(kind: EntryKind, paramName: string) {
  const cfg = CONFIG[kind]

  const PATCH = route<Record<string, string>>(async ({ request, params, supabase }) => {
    const id = pathId(params[paramName], cfg.noun)
    const body = await parseBody(request, entryUpdateSchema)
    const existing = await findEntry(supabase, kind, id)

    await Promise.all([
      body.typeId
        ? requireUsableType(supabase, cfg.typeTable, body.typeId, existing.building_id)
        : undefined,
      body.paymentMethodId
        ? requireActiveLookup(supabase, "payment_methods", body.paymentMethodId, "payment method")
        : undefined,
    ])

    const changes: Record<string, unknown> = {}
    if (body.amount !== undefined) changes.amount = body.amount
    if (body.typeId !== undefined) changes[cfg.typeColumn] = body.typeId
    if (body.date !== undefined) changes[cfg.dateColumn] = body.date
    if (body.paymentMethodId !== undefined) changes.payment_method_id = body.paymentMethodId
    if (body.notes !== undefined) changes.notes = body.notes || null

    const { data, error } = await supabase
      .from(kind)
      .update(changes)
      .eq("id", id)
      .select(cfg.columns)
      .maybeSingle()

    if (error) throw dbError(error)
    if (!data) throw notFound(cfg.noun)
    return ok(cfg.map(data))
  })

  const DELETE = route<Record<string, string>>(async ({ params, supabase }) => {
    const id = pathId(params[paramName], cfg.noun)
    await findEntry(supabase, kind, id)

    const { error } = await supabase.from(kind).delete().eq("id", id)
    if (error) throw dbError(error)
    return noContent()
  })

  return { PATCH, DELETE }
}
