"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"

const DISTRIBUTION = [
  { label: "Haziq", percent: 50 },
  { label: "Mosque", percent: 15 },
  { label: "Maintenance building", percent: 25 },
  { label: "Saving account", percent: 10 },
] as const

interface ProfitDistributionCardProps {
  monthlyProfit: number
}

export function ProfitDistributionCard({ monthlyProfit }: ProfitDistributionCardProps) {
  const distributable = Math.max(0, monthlyProfit)

  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <span className="flex h-1.5 w-1.5 rounded-full bg-primary" />
          Profit distribution
        </CardTitle>
        <CardDescription className="text-xs">
          Split of this month&apos;s profit ({formatCurrency(distributable)})
        </CardDescription>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {monthlyProfit < 0 ? (
          <p className="text-sm text-muted-foreground">
            No distribution this month — expenses exceed income.
          </p>
        ) : (
          <ul className="space-y-3">
            {DISTRIBUTION.map((item) => {
              const amount = (distributable * item.percent) / 100
              return (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 border-b border-border/60 pb-2 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground">{item.percent}%</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-foreground">
                    {formatCurrency(amount)}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
