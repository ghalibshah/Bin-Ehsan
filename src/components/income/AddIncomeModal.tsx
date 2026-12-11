"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { errorMessage } from "@/lib/api"
import { todayISO } from "@/lib/utils"
import type { PaymentMethod } from "@/types/common"
import type { IncomeInput, IncomeType } from "@/types/income"
import { Loader2 } from "lucide-react"

interface AddIncomeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Income types that can be chosen (from the database). */
  types: IncomeType[]
  /** Payment methods that can be chosen (from the database). */
  paymentMethods: PaymentMethod[]
  onSubmit: (data: IncomeInput) => Promise<void>
}

interface FormErrors {
  amount?: string
  typeId?: string
  date?: string
  paymentMethodId?: string
}

const emptyForm = () => ({
  amount: "",
  typeId: "",
  date: todayISO(),
  paymentMethodId: "",
  notes: "",
})

export function AddIncomeModal({ open, onOpenChange, types, paymentMethods, onSubmit }: AddIncomeModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState("")
  const [formData, setFormData] = useState(emptyForm)

  // The first payment method is preselected, as before.
  const paymentMethodId = formData.paymentMethodId || paymentMethods[0]?.id || ""

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {}
    if (!formData.amount || !(parseFloat(formData.amount) > 0)) {
      nextErrors.amount = "Enter a valid amount"
    }
    if (!formData.typeId) {
      nextErrors.typeId = "Select an income type"
    }
    if (!formData.date) {
      nextErrors.date = "Select a date"
    }
    if (!paymentMethodId) {
      nextErrors.paymentMethodId = "Select a payment method"
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!validateForm()) return

    setIsSubmitting(true)
    setSubmitError("")
    try {
      await onSubmit({
        amount: parseFloat(formData.amount),
        typeId: formData.typeId,
        date: formData.date,
        paymentMethodId,
        notes: formData.notes.trim() || null,
      })
      setFormData(emptyForm())
      setErrors({})
      onOpenChange(false)
    } catch (error) {
      // Keep the form open with what was typed so it can be corrected or retried.
      setSubmitError(errorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] max-h-[95vh] overflow-y-auto">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-semibold">Add income</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Record money received for this building. Rent is recorded on the Rental page and
            appears here automatically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 py-2">
          <div className="space-y-2">
            <Label htmlFor="income-amount" error={!!errors.amount}>Amount (PKR)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                PKR
              </span>
              <Input
                id="income-amount"
                inputMode="decimal"
                placeholder="0"
                value={formData.amount}
                onChange={(event) => {
                  setFormData((prev) => ({ ...prev, amount: event.target.value.replace(/[^0-9.]/g, "") }))
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }))
                }}
                className="pl-14 h-11"
                error={!!errors.amount}
              />
            </div>
            {errors.amount && <p className="text-xs text-destructive">{errors.amount}</p>}
          </div>

          <div className="space-y-2">
            <Label error={!!errors.typeId}>Income type</Label>
            <Select
              value={formData.typeId}
              onValueChange={(value) => {
                setFormData((prev) => ({ ...prev, typeId: value }))
                if (errors.typeId) setErrors((prev) => ({ ...prev, typeId: undefined }))
              }}
            >
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {types.map((type) => (
                  <SelectItem key={type.id} value={type.id}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.typeId && <p className="text-xs text-destructive">{errors.typeId}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="income-date" error={!!errors.date}>Date</Label>
            <Input
              id="income-date"
              type="date"
              value={formData.date}
              onChange={(event) => {
                setFormData((prev) => ({ ...prev, date: event.target.value }))
                if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }))
              }}
              className="h-11"
              error={!!errors.date}
            />
            {errors.date && <p className="text-xs text-destructive">{errors.date}</p>}
          </div>

          <div className="space-y-2">
            <Label error={!!errors.paymentMethodId}>Payment method</Label>
            <Select
              value={paymentMethodId}
              onValueChange={(value) => {
                setFormData((prev) => ({ ...prev, paymentMethodId: value }))
                if (errors.paymentMethodId) setErrors((prev) => ({ ...prev, paymentMethodId: undefined }))
              }}
            >
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method.id} value={method.id}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.paymentMethodId && (
              <p className="text-xs text-destructive">{errors.paymentMethodId}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="income-notes">Notes</Label>
            <Textarea
              id="income-notes"
              placeholder="Optional details"
              value={formData.notes}
              onChange={(event) => setFormData((prev) => ({ ...prev, notes: event.target.value }))}
              rows={3}
              maxLength={1000}
            />
          </div>

          {submitError && (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          )}

          <DialogFooter className="gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save income"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
