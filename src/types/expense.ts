import type { EntryType, PaymentMethod, TypeRef } from "./common"

export type ExpenseType = EntryType

export interface Expense {
  id: string
  buildingId: string
  amount: number
  /** YYYY-MM-DD */
  date: string
  notes: string | null
  createdAt: string
  type: TypeRef
  paymentMethod: PaymentMethod
}

export interface ExpenseInput {
  amount: number
  typeId: string
  /** YYYY-MM-DD */
  date: string
  paymentMethodId: string
  notes?: string | null
}
