"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import type { DistributionShare } from "@/types/building"

interface ProfitDistributionCardProps {
  monthlyProfit: number
  /** The split and each share's amount, calculated by the backend. */
  distribution: DistributionShare[]
}

export function ProfitDistributionCard({ monthlyProfit, distribution }: ProfitDistributionCardProps) {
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
        ) : distribution.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No profit split has been set up.
          </p>
        ) : (
          <ul className="space-y-3">
            {distribution.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-border/60 pb-2 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">{item.percent}%</p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-foreground">
                  {formatCurrency(item.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
