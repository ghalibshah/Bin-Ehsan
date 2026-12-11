"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { errorMessage } from "@/lib/api"
import type { Flat, FlatInput, FlatType } from "@/types/rental"
import { Loader2 } from "lucide-react"

interface EditFlatModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  flat: Flat
  /** Flat types that can be chosen (from the database). */
  flatTypes: FlatType[]
  onSubmit: (flatId: string, data: FlatInput) => Promise<void>
}

const formFromFlat = (flat: Flat) => ({
  flatNumber: flat.flatNumber,
  floor: flat.floor,
  flatTypeId: flat.flatType.id,
  monthlyRent: flat.monthlyRent,
  tenantName: flat.tenantName || '',
  tenantPhone: flat.tenantPhone || '',
})

export function EditFlatModal({ open, onOpenChange, flat, flatTypes, onSubmit }: EditFlatModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [formData, setFormData] = useState(() => formFromFlat(flat))

  // Reset form when flat changes
  useEffect(() => {
    setFormData(formFromFlat(flat))
    setSubmitError("")
  }, [flat])

  // Keep the flat's current type selectable even if it is no longer offered.
  const typeOptions = flatTypes.some((type) => type.id === flat.flatType.id)
    ? flatTypes
    : [...flatTypes, flat.flatType]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.flatNumber.trim()) {
      setSubmitError("Flat number is required")
      return
    }
    
    setIsSubmitting(true)
    setSubmitError("")
    try {
      await onSubmit(flat.id, {
        flatNumber: formData.flatNumber.trim(),
        floor: formData.floor,
        flatTypeId: formData.flatTypeId,
        monthlyRent: formData.monthlyRent,
        // A flat with a tenant name counts as occupied.
        tenantName: formData.tenantName.trim() || null,
        tenantPhone: formData.tenantPhone.trim() || null,
      })
      onOpenChange(false)
    } catch (error) {
      setSubmitError(errorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-lg font-semibold">
            Edit Flat {flat.flatNumber}
          </DialogTitle>
          <DialogDescription className="text-sm">
            Update the details for this flat
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Flat Number */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Flat Number *</Label>
              <Input
                value={formData.flatNumber}
                onChange={(e) => setFormData(prev => ({ ...prev, flatNumber: e.target.value }))}
                className="h-10"
                placeholder="e.g., 101"
                maxLength={20}
              />
            </div>

            {/* Floor */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Floor *</Label>
              <Input
                type="number"
                min={0}
                value={formData.floor}
                onChange={(e) => setFormData(prev => ({ ...prev, floor: parseInt(e.target.value) || 0 }))}
                className="h-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Type */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Flat Type *</Label>
              <Select
                value={formData.flatTypeId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, flatTypeId: value }))}
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {typeOptions.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Monthly Rent */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Monthly Rent (PKR) *</Label>
              <Input
                type="number"
                min={0}
                value={formData.monthlyRent}
                onChange={(e) => setFormData(prev => ({ ...prev, monthlyRent: parseFloat(e.target.value) || 0 }))}
                className="h-10"
              />
            </div>
          </div>

          {/* Tenant Name */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Tenant Name</Label>
            <Input
              value={formData.tenantName}
              onChange={(e) => setFormData(prev => ({ ...prev, tenantName: e.target.value }))}
              className="h-10"
              placeholder="Leave empty if vacant"
              maxLength={120}
            />
          </div>

          {/* Tenant Phone */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Tenant Phone</Label>
            <Input
              value={formData.tenantPhone}
              onChange={(e) => setFormData(prev => ({ ...prev, tenantPhone: e.target.value }))}
              className="h-10"
              placeholder="Contact number"
              maxLength={30}
            />
          </div>

          {submitError && (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          )}

          <DialogFooter className="gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
