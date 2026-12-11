import { z } from "zod"
import { label, percent } from "./common"

/**
 * Body for replacing a building's profit split.
 * An empty list removes the building's own split so the default applies.
 */
export const profitDistributionSchema = z
  .object({
    rules: z
      .array(z.object({ label: label(), percent }), { error: "Rules must be a list" })
      .max(20, "A split can have at most 20 parts"),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>()
    for (const rule of value.rules) {
      const key = rule.label.toLowerCase()
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["rules"],
          message: `"${rule.label}" is listed more than once`,
        })
        return
      }
      seen.add(key)
    }

    if (value.rules.length === 0) return

    const total = value.rules.reduce((sum, rule) => sum + Math.round(rule.percent * 100), 0) / 100
    if (total !== 100) {
      ctx.addIssue({
        code: "custom",
        path: ["rules"],
        message: `Percentages must total 100, but they total ${total}`,
      })
    }
  })
