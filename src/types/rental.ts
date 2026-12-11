import type { PaymentMethod } from "./common"

export type RentStatus = "paid" | "pending" | "overdue" | "partial"

export interface FlatType {
  id: string
  code: string
  label: string
}

export interface Flat {
  id: string
  buildingId: string
  flatNumber: string
  floor: number
  flatType: FlatType
  monthlyRent: number
  tenantName: string | null
  tenantPhone: string | null
  isOccupied: boolean
  /**
   * This month's rent status. "pending" when an occupied flat has no payment
   * recorded yet; null for a vacant flat with no payment this month.
   */
  currentMonthStatus: RentStatus | null
  /** YYYY-MM-DD */
  lastPaymentDate: string | null
  /** Unpaid rent across all recorded months, including this month. */
  totalDue: number
}

export interface FlatInput {
  flatNumber: string
  floor: number
  flatTypeId: string
  monthlyRent: number
  tenantName: string | null
  tenantPhone: string | null
}

export interface RentPayment {
  id: string
  flatId: string
  /** YYYY-MM */
  month: string
  /** The rent that was due for this month when the payment was first recorded. */
  rentDue: number
  amount: number
  status: RentStatus
  /** YYYY-MM-DD */
  paidDate: string | null
  paymentMethod: PaymentMethod | null
  notes: string | null
}

export interface RentPaymentInput {
  status: RentStatus
  amount: number
  /** Required when status is "paid" or "partial". */
  paymentMethodId?: string | null
  /** YYYY-MM-DD. Defaults to today. */
  paidDate?: string | null
  notes?: string | null
}

export interface RentalSummary {
  /** Current month, YYYY-MM (Pakistan time). */
  month: string
  totalFlats: number
  occupiedFlats: number
  vacantFlats: number
  paidCount: number
  pendingCount: number
  overdueCount: number
  partialCount: number
  expectedRent: number
  /** Money actually received for this month, including partial payments. */
  collectedRent: number
  totalDue: number
  collectionRate: number
}

/**
 * Presentation of the four rent statuses. The statuses themselves are fixed
 * by the database (a constrained column), so only their colours live here.
 */
export const RENT_STATUS_CONFIG: Record<RentStatus, { label: string; color: string; bgColor: string }> = {
  paid: { label: "Paid", color: "hsl(152, 16%, 28%)", bgColor: "hsl(150, 14%, 94%)" },
  pending: { label: "Pending", color: "hsl(32, 36%, 36%)", bgColor: "hsl(36, 36%, 94%)" },
  overdue: { label: "Overdue", color: "hsl(8, 42%, 38%)", bgColor: "hsl(8, 32%, 95%)" },
  partial: { label: "Partial", color: "hsl(28, 24%, 34%)", bgColor: "hsl(32, 22%, 94%)" },
}

export const RENT_STATUSES = Object.keys(RENT_STATUS_CONFIG) as RentStatus[]
