import type { EntryType, PaymentMethod, TypeRef } from "@/types/common"
import type { DistributionRule } from "@/types/building"
import type { Expense } from "@/types/expense"
import type { Income } from "@/types/income"
import type { FlatType, RentPayment, RentStatus } from "@/types/rental"

/**
 * Column lists for supabase.from(...).select(...) and the functions that turn
 * the snake_case rows into the camelCase shapes in src/types.
 */

const TYPE_REF_COLUMNS = "id, label, icon, color, bg_color"
const PAYMENT_METHOD_COLUMNS = "id, code, label"

export const LOOKUP_COLUMNS = "id, code, label"

export const TYPE_COLUMNS = "id, building_id, label, icon, color, bg_color, is_system, is_active, sort_order"

export const EXPENSE_COLUMNS =
  `id, building_id, amount, expense_date, notes, created_at, ` +
  `type:expense_types(${TYPE_REF_COLUMNS}), payment_method:payment_methods(${PAYMENT_METHOD_COLUMNS})`

export const INCOME_COLUMNS =
  `id, building_id, amount, income_date, notes, created_at, rent_payment_id, ` +
  `type:income_types(${TYPE_REF_COLUMNS}), payment_method:payment_methods(${PAYMENT_METHOD_COLUMNS})`

export const RENT_PAYMENT_COLUMNS =
  `id, flat_id, month, rent_due, amount, status, paid_date, notes, ` +
  `payment_method:payment_methods(${PAYMENT_METHOD_COLUMNS})`

export const DISTRIBUTION_COLUMNS = "id, label, percent, sort_order"

interface TypeRefRow {
  id: string
  label: string
  icon: string
  color: string
  bg_color: string
}

export interface TypeRow extends TypeRefRow {
  building_id: string | null
  is_system: boolean
  is_active: boolean
  sort_order: number
}

interface LookupRow {
  id: string
  code: string
  label: string
}

interface EntryRow {
  id: string
  building_id: string
  amount: number | string
  notes: string | null
  created_at: string
  type: TypeRefRow
  payment_method: LookupRow
}

export interface ExpenseRow extends EntryRow {
  expense_date: string
}

export interface IncomeRow extends EntryRow {
  income_date: string
  rent_payment_id: string | null
}

export interface RentPaymentRow {
  id: string
  flat_id: string
  month: string
  rent_due: number | string
  amount: number | string
  status: RentStatus
  paid_date: string | null
  notes: string | null
  payment_method: LookupRow | null
}

export interface DistributionRow {
  id: string
  label: string
  percent: number | string
  sort_order: number
}

const toTypeRef = (row: TypeRefRow): TypeRef => ({
  id: row.id,
  label: row.label,
  icon: row.icon,
  color: row.color,
  bgColor: row.bg_color,
})

export const toLookup = (row: LookupRow): PaymentMethod & FlatType => ({
  id: row.id,
  code: row.code,
  label: row.label,
})

export const toEntryType = (row: TypeRow): EntryType => ({
  ...toTypeRef(row),
  buildingId: row.building_id,
  isSystem: row.is_system,
  sortOrder: row.sort_order,
})

export const toExpense = (row: ExpenseRow): Expense => ({
  id: row.id,
  buildingId: row.building_id,
  amount: Number(row.amount),
  date: row.expense_date,
  notes: row.notes,
  createdAt: row.created_at,
  type: toTypeRef(row.type),
  paymentMethod: toLookup(row.payment_method),
})

export const toIncome = (row: IncomeRow): Income => ({
  id: row.id,
  buildingId: row.building_id,
  amount: Number(row.amount),
  date: row.income_date,
  notes: row.notes,
  createdAt: row.created_at,
  type: toTypeRef(row.type),
  paymentMethod: toLookup(row.payment_method),
  rentPaymentId: row.rent_payment_id,
})

export const toRentPayment = (row: RentPaymentRow): RentPayment => ({
  id: row.id,
  flatId: row.flat_id,
  month: row.month.slice(0, 7),
  rentDue: Number(row.rent_due),
  amount: Number(row.amount),
  status: row.status,
  paidDate: row.paid_date,
  paymentMethod: row.payment_method ? toLookup(row.payment_method) : null,
  notes: row.notes,
})

export const toDistributionRule = (row: DistributionRow): DistributionRule => ({
  id: row.id,
  label: row.label,
  percent: Number(row.percent),
  sortOrder: row.sort_order,
})
