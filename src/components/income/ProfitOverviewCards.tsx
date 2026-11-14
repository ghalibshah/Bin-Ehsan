"use client"

import { Card, CardContent } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { Wallet, ArrowDownLeft, TrendingUp, BarChart3 } from "lucide-react"

interface ProfitOverviewCardsProps {
  monthlyIncome: number
  monthlyExpense: number
  monthlyProfit: number
  totalProfit: number
}

export function ProfitOverviewCards({
  monthlyIncome,
  monthlyExpense,
  monthlyProfit,
  totalProfit,
}: ProfitOverviewCardsProps) {
  const cards = [
    {
      title: "Income",
      subtitle: "Current month",
      value: formatCurrency(monthlyIncome),
      icon: Wallet,
    },
    {
      title: "Expenses",
      subtitle: "Current month",
      value: formatCurrency(monthlyExpense),
      icon: ArrowDownLeft,
    },
    {
      title: "Monthly profit",
      subtitle: "Income − expenses",
      value: formatCurrency(monthlyProfit),
      icon: TrendingUp,
      emphasize: true,
    },
    {
      title: "Total profit",
      subtitle: "All time",
      value: formatCurrency(totalProfit),
      icon: BarChart3,
    },
  ]

  return (
    <div className="space-y-2">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Profit overview</h3>
        <p className="text-xs text-muted-foreground">
          Profit = income − expenses
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {card.title}
                  </p>
                  <p
                    className={`text-lg font-semibold tracking-tight ${
                      card.emphasize
                        ? monthlyProfit >= 0
                          ? "text-[hsl(152,30%,28%)]"
                          : "text-destructive"
                        : "text-foreground"
                    }`}
                  >
                    {card.value}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{card.subtitle}</p>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <card.icon className="h-4 w-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
