/**
 * Shapes shared by the API routes and the frontend.
 * Everything here is loaded from the database; nothing is hardcoded.
 */

export interface PaymentMethod {
  id: string
  /** Stable key such as "cash" or "bank". Only used for styling. */
  code: string
  label: string
}

/** How an expense or income type looks wherever it is shown. */
export interface TypeRef {
  id: string
  label: string
  icon: string
  color: string
  bgColor: string
}

/** An expense or income type that can be picked in forms. */
export interface EntryType extends TypeRef {
  /** null = shared by all buildings, otherwise a custom type of one building. */
  buildingId: string | null
  /** Built-in types cannot be renamed or removed. */
  isSystem: boolean
  sortOrder: number
}

export interface EntryTypeInput {
  label: string
  icon?: string
  color?: string
  bgColor?: string
}

/** Total of one type inside a period. */
export interface TypeTotal {
  typeId: string
  label: string
  icon: string
  color: string
  bgColor: string
  amount: number
}

export interface TrendPoint {
  /** YYYY-MM-DD */
  date: string
  amount: number
}

/** Summary of expenses or incomes for one building. */
export interface EntrySummary {
  /** Current month, YYYY-MM (Pakistan time). */
  month: string
  totalCurrentMonth: number
  totalTransactions: number
  highestType: TypeTotal | null
  /** Average monthly total over the last 6 months that have entries. */
  averageMonthly: number
  /** Daily totals for the last 30 days, oldest first. */
  trend: TrendPoint[]
  /** This month's totals by type, largest first. */
  breakdown: TypeTotal[]
}

export interface Page<T> {
  data: T[]
  /** Number of rows that match the filters, ignoring paging. */
  total: number
}

export interface ListQuery {
  from?: string
  to?: string
  typeId?: string
  limit?: number
  offset?: number
}
