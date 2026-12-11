import type { ServerSupabaseClient } from "@/lib/supabase/server"
import { typeCreateSchema, typeUpdateSchema } from "@/lib/validation/types"
import { HttpError, dbError, noContent, notFound, ok } from "./http"
import { TYPE_COLUMNS, toEntryType, type TypeRow } from "./mappers"
import { requireBuilding } from "./queries"
import { parseBody, pathId, route } from "./route"

/**
 * Expense types and income types work the same way, so both sets of
 * endpoints are built from here.
 */
type TypeTable = "expense_types" | "income_types"

const NOUN: Record<TypeTable, string> = {
  expense_types: "Expense type",
  income_types: "Income type",
}

// Look of a new custom type when the caller does not choose one.
const DEFAULT_ICON: Record<TypeTable, string> = {
  expense_types: "📋",
  income_types: "•",
}

const DEFAULT_PALETTE = [
  { color: "hsl(30, 8%, 28%)", bg_color: "hsl(36, 14%, 93%)" },
  { color: "hsl(160, 10%, 32%)", bg_color: "hsl(150, 12%, 94%)" },
  { color: "hsl(20, 18%, 36%)", bg_color: "hsl(24, 20%, 94%)" },
]

interface ScopeRow {
  id: string
  building_id: string | null
  label: string
  is_active: boolean
}

/** Every type a building can see: shared ones and its own, including removed ones. */
async function typesInScope(supabase: ServerSupabaseClient, table: TypeTable, buildingId: string) {
  const { data, error } = await supabase
    .from(table)
    .select("id, building_id, label, is_active")
    .or(`building_id.is.null,building_id.eq.${buildingId}`)
  if (error) throw dbError(error)
  return (data ?? []) as ScopeRow[]
}

const sameLabel = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

const duplicate = (label: string) => new HttpError(409, "CONFLICT", `A type named "${label}" already exists`)

/** GET (list) and POST (add custom type) for /api/buildings/[id]/expense-types|income-types */
export function typeCollectionHandlers(table: TypeTable) {
  const GET = route<{ id: string }>(async ({ params, supabase }) => {
    const buildingId = await requireBuilding(supabase, params.id)

    const { data, error } = await supabase
      .from(table)
      .select(TYPE_COLUMNS)
      .eq("is_active", true)
      .or(`building_id.is.null,building_id.eq.${buildingId}`)
      .order("is_system", { ascending: false })
      .order("sort_order")
      .order("created_at")

    if (error) throw dbError(error)
    return ok(((data ?? []) as TypeRow[]).map(toEntryType))
  })

  const POST = route<{ id: string }>(async ({ request, params, supabase }) => {
    const body = await parseBody(request, typeCreateSchema)
    const buildingId = await requireBuilding(supabase, params.id)

    const scope = await typesInScope(supabase, table, buildingId)
    const match = scope.find((row) => sameLabel(row.label, body.label))

    const look = {
      ...(body.icon !== undefined ? { icon: body.icon } : {}),
      ...(body.color !== undefined ? { color: body.color } : {}),
      ...(body.bgColor !== undefined ? { bg_color: body.bgColor } : {}),
    }

    if (match) {
      if (match.building_id === null || match.is_active) throw duplicate(body.label)

      // The building had this type before and removed it: bring it back, so
      // old records and new ones share one type.
      const { data, error } = await supabase
        .from(table)
        .update({ is_active: true, label: body.label, ...look })
        .eq("id", match.id)
        .select(TYPE_COLUMNS)
        .single()
      if (error) throw dbError(error, { unique: duplicate(body.label).message })
      return ok(toEntryType(data as TypeRow), 201)
    }

    const customCount = scope.filter((row) => row.building_id !== null).length
    const palette = DEFAULT_PALETTE[customCount % DEFAULT_PALETTE.length]

    const { data, error } = await supabase
      .from(table)
      .insert({
        building_id: buildingId,
        label: body.label,
        icon: DEFAULT_ICON[table],
        ...palette,
        ...look,
      })
      .select(TYPE_COLUMNS)
      .single()

    if (error) throw dbError(error, { unique: duplicate(body.label).message })
    return ok(toEntryType(data as TypeRow), 201)
  })

  return { GET, POST }
}

/** Loads a custom type that can still be changed, or ends the request. */
async function findEditableType(supabase: ServerSupabaseClient, table: TypeTable, id: string, action: string) {
  const { data, error } = await supabase.from(table).select(TYPE_COLUMNS).eq("id", id).maybeSingle()
  if (error) throw dbError(error)

  const row = data as TypeRow | null
  if (!row || !row.is_active) throw notFound(NOUN[table])
  if (row.is_system || row.building_id === null) {
    throw new HttpError(403, "SYSTEM_TYPE", `Built-in types cannot be ${action}`)
  }
  return row as TypeRow & { building_id: string }
}

/** PATCH (change) and DELETE (remove) for /api/expense-types|income-types/[typeId] */
export function typeItemHandlers(table: TypeTable) {
  const PATCH = route<{ typeId: string }>(async ({ request, params, supabase }) => {
    const id = pathId(params.typeId, NOUN[table])
    const body = await parseBody(request, typeUpdateSchema)
    const existing = await findEditableType(supabase, table, id, "changed")

    if (body.label !== undefined && !sameLabel(body.label, existing.label)) {
      const scope = await typesInScope(supabase, table, existing.building_id)
      const clash = scope.find((row) => row.id !== id && sameLabel(row.label, body.label!))
      if (clash) {
        throw clash.is_active || clash.building_id === null
          ? duplicate(body.label)
          : new HttpError(
              409,
              "CONFLICT",
              `"${body.label}" was used before and then removed. Add it again instead of renaming.`
            )
      }
    }

    const changes: Record<string, unknown> = {}
    if (body.label !== undefined) changes.label = body.label
    if (body.icon !== undefined) changes.icon = body.icon
    if (body.color !== undefined) changes.color = body.color
    if (body.bgColor !== undefined) changes.bg_color = body.bgColor
    if (body.sortOrder !== undefined) changes.sort_order = body.sortOrder

    const { data, error } = await supabase
      .from(table)
      .update(changes)
      .eq("id", id)
      .select(TYPE_COLUMNS)
      .maybeSingle()

    if (error) throw dbError(error, { unique: duplicate(body.label ?? existing.label).message })
    if (!data) throw notFound(NOUN[table])
    return ok(toEntryType(data as TypeRow))
  })

  // Removing a type hides it from the forms. Records that already use it keep it.
  const DELETE = route<{ typeId: string }>(async ({ params, supabase }) => {
    const id = pathId(params.typeId, NOUN[table])
    await findEditableType(supabase, table, id, "removed")

    const { error } = await supabase.from(table).update({ is_active: false }).eq("id", id)
    if (error) throw dbError(error)
    return noContent()
  })

  return { PATCH, DELETE }
}
