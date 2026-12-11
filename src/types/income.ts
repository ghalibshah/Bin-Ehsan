import type { EntryType, PaymentMethod, TypeRef } from "./common"

export type IncomeType = EntryType

export interface Income {
  id: string
  buildingId: string
  amount: number
  /** YYYY-MM-DD */
  date: string
  notes: string | null
  createdAt: string
  type: TypeRef
  paymentMethod: PaymentMethod
  /**
   * Set when this entry was created automatically from a rent payment.
   * Such entries can only be changed on the Rental page.
   */
  rentPaymentId: string | null
}

export interface IncomeInput {
  amount: number
  typeId: string
  /** YYYY-MM-DD */
  date: string
  paymentMethodId: string
  notes?: string | null
}
