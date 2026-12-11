import type { PaymentMethod } from "./common"
import type { FlatType } from "./rental"

export interface Building {
  id: string
  slug: string
  name: string
  address: string | null
  establishedYear: number | null
  markColor: string
  /** Number of current (non-archived) flats. */
  units: number
}

export interface Lookups {
  paymentMethods: PaymentMethod[]
  flatTypes: FlatType[]
}

export interface DistributionShare {
  id: string
  label: string
  percent: number
  /** This share of the current month's profit (0 when there is a loss). */
  amount: number
}

export interface ProfitOverview {
  /** Current month, YYYY-MM (Pakistan time). */
  month: string
  monthlyIncome: number
  monthlyExpense: number
  monthlyProfit: number
  totalIncome: number
  totalExpense: number
  totalProfit: number
  distribution: DistributionShare[]
}

export interface DistributionRule {
  id: string
  label: string
  percent: number
  sortOrder: number
}

export interface ProfitDistribution {
  /** true when the building has its own split, false when it uses the default. */
  isCustom: boolean
  rules: DistributionRule[]
}

export interface DistributionRuleInput {
  label: string
  percent: number
}
