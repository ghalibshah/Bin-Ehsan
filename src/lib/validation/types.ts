import { z } from "zod"
import { hasAnyField, label } from "./common"

// Colours end up in style attributes, so only plain hex or hsl() values are accepted.
const COLOR = /^(#[0-9a-fA-F]{3,8}|hsl\(\s*\d{1,3}(\.\d+)?\s*,\s*\d{1,3}(\.\d+)?%\s*,\s*\d{1,3}(\.\d+)?%\s*\))$/

const color = z
  .string({ error: "Colour must be text" })
  .trim()
  .regex(COLOR, "Colour must be a hex value or hsl(h, s%, l%)")

const icon = z
  .string({ error: "Icon must be text" })
  .trim()
  .min(1, "Icon cannot be empty")
  .max(8, "Icon must be a single symbol or emoji")

/** Body for adding a custom expense or income type. */
export const typeCreateSchema = z.object({
  label: label(),
  icon: icon.optional(),
  color: color.optional(),
  bgColor: color.optional(),
})

/** Body for changing a custom type. Only sent fields change. */
export const typeUpdateSchema = z
  .object({
    label: label().optional(),
    icon: icon.optional(),
    color: color.optional(),
    bgColor: color.optional(),
    sortOrder: z
      .number({ error: "Sort order must be a number" })
      .int("Sort order must be a whole number")
      .min(0, "Sort order cannot be negative")
      .max(10000, "Sort order is too large")
      .optional(),
  })
  .refine(hasAnyField, "Nothing to update")
