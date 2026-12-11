/**
 * Typed client for the /api routes. This is the only place the frontend
 * talks to the backend; every list, type and total shown in the app comes
 * through these functions.
 */

import type {
  Building,
  DistributionRuleInput,
  Lookups,
  ProfitDistribution,
  ProfitOverview,
} from "@/types/building"
import type { EntrySummary, EntryType, EntryTypeInput, ListQuery, Page } from "@/types/common"
import type { Expense, ExpenseInput, ExpenseType } from "@/types/expense"
import type { Income, IncomeInput, IncomeType } from "@/types/income"
import type { Flat, FlatInput, RentPayment, RentPaymentInput, RentalSummary } from "@/types/rental"

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message)
    this.name = "ApiError"
  }
}

/** A message that is safe to show to the user for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return "Something went wrong. Please try again."
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      credentials: "same-origin",
    })
  } catch {
    throw new ApiError(0, "NETWORK", "Could not reach the server. Check your connection and try again.")
  }

  if (response.status === 401) {
    // The session ended: go back to the login page.
    if (typeof window !== "undefined") window.location.assign("/login")
    throw new ApiError(401, "UNAUTHENTICATED", "Your session has ended. Please sign in again.")
  }

  if (response.status === 204) return undefined as T

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    // Not JSON (for example a proxy error page). Handled below.
  }

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error
    throw new ApiError(
      response.status,
      error?.code ?? "UNKNOWN",
      error?.message ?? "Something went wrong. Please try again.",
      error?.details
    )
  }

  return payload as T
}

function queryString(query?: ListQuery | Record<string, string | number | undefined>): string {
  const params = new URLSearchParams()
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value))
  })
  const text = params.toString()
  return text ? `?${text}` : ""
}

// ---------------------------------------------------------------------------
// Buildings and lookups
// ---------------------------------------------------------------------------

export const fetchBuildings = () => request<Building[]>("GET", "/buildings")

export const fetchLookups = () => request<Lookups>("GET", "/lookups")

// ---------------------------------------------------------------------------
// Expense types and income types
// ---------------------------------------------------------------------------

export const fetchExpenseTypes = (buildingId: string) =>
  request<ExpenseType[]>("GET", `/buildings/${buildingId}/expense-types`)

export const createExpenseType = (buildingId: string, input: EntryTypeInput) =>
  request<ExpenseType>("POST", `/buildings/${buildingId}/expense-types`, input)

export const updateExpenseType = (typeId: string, input: Partial<EntryTypeInput> & { sortOrder?: number }) =>
  request<ExpenseType>("PATCH", `/expense-types/${typeId}`, input)

export const deleteExpenseType = (typeId: string) => request<void>("DELETE", `/expense-types/${typeId}`)

export const fetchIncomeTypes = (buildingId: string) =>
  request<IncomeType[]>("GET", `/buildings/${buildingId}/income-types`)

export const createIncomeType = (buildingId: string, input: EntryTypeInput) =>
  request<IncomeType>("POST", `/buildings/${buildingId}/income-types`, input)

export const updateIncomeType = (typeId: string, input: Partial<EntryTypeInput> & { sortOrder?: number }) =>
  request<EntryType>("PATCH", `/income-types/${typeId}`, input)

export const deleteIncomeType = (typeId: string) => request<void>("DELETE", `/income-types/${typeId}`)

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

export const fetchExpenses = (buildingId: string, query?: ListQuery) =>
  request<Page<Expense>>("GET", `/buildings/${buildingId}/expenses${queryString(query)}`)

export const fetchExpenseSummary = (buildingId: string) =>
  request<EntrySummary>("GET", `/buildings/${buildingId}/expenses/summary`)

export const createExpense = (buildingId: string, input: ExpenseInput) =>
  request<Expense>("POST", `/buildings/${buildingId}/expenses`, input)

export const updateExpense = (expenseId: string, input: Partial<ExpenseInput>) =>
  request<Expense>("PATCH", `/expenses/${expenseId}`, input)

export const deleteExpense = (expenseId: string) => request<void>("DELETE", `/expenses/${expenseId}`)

// ---------------------------------------------------------------------------
// Incomes
// ---------------------------------------------------------------------------

export const fetchIncomes = (buildingId: string, query?: ListQuery) =>
  request<Page<Income>>("GET", `/buildings/${buildingId}/incomes${queryString(query)}`)

export const fetchIncomeSummary = (buildingId: string) =>
  request<EntrySummary>("GET", `/buildings/${buildingId}/incomes/summary`)

export const createIncome = (buildingId: string, input: IncomeInput) =>
  request<Income>("POST", `/buildings/${buildingId}/incomes`, input)

export const updateIncome = (incomeId: string, input: Partial<IncomeInput>) =>
  request<Income>("PATCH", `/incomes/${incomeId}`, input)

export const deleteIncome = (incomeId: string) => request<void>("DELETE", `/incomes/${incomeId}`)

// ---------------------------------------------------------------------------
// Flats and rent
// ---------------------------------------------------------------------------

export const fetchFlats = (buildingId: string) => request<Flat[]>("GET", `/buildings/${buildingId}/flats`)

export const createFlat = (buildingId: string, input: FlatInput) =>
  request<Flat>("POST", `/buildings/${buildingId}/flats`, input)

export const updateFlat = (flatId: string, input: Partial<FlatInput>) =>
  request<Flat>("PATCH", `/flats/${flatId}`, input)

/** Archives the flat. Its rent history is kept. */
export const deleteFlat = (flatId: string) => request<void>("DELETE", `/flats/${flatId}`)

export const fetchRentPayments = (
  buildingId: string,
  query?: { flatId?: string; from?: string; to?: string }
) => request<RentPayment[]>("GET", `/buildings/${buildingId}/rent-payments${queryString(query)}`)

/**
 * Creates or updates one flat's rent for one month (YYYY-MM).
 * The matching Rental income entry is kept in sync by the backend.
 */
export const recordRentPayment = (flatId: string, month: string, input: RentPaymentInput) =>
  request<RentPayment>("PUT", `/flats/${flatId}/rent-payments/${month}`, input)

export const fetchRentalSummary = (buildingId: string) =>
  request<RentalSummary>("GET", `/buildings/${buildingId}/rentals/summary`)

// ---------------------------------------------------------------------------
// Profit
// ---------------------------------------------------------------------------

export const fetchProfit = (buildingId: string) => request<ProfitOverview>("GET", `/buildings/${buildingId}/profit`)

export const fetchProfitDistribution = (buildingId: string) =>
  request<ProfitDistribution>("GET", `/buildings/${buildingId}/profit-distribution`)

/** Percentages must total 100. An empty list restores the default split. */
export const updateProfitDistribution = (buildingId: string, rules: DistributionRuleInput[]) =>
  request<ProfitDistribution>("PUT", `/buildings/${buildingId}/profit-distribution`, { rules })
