"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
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
import type { ExpenseType } from "@/types/expense"
import type { IncomeType } from "@/types/income"
import { IncomeTypeManager } from "@/components/income/IncomeTypeManager"
import type { Flat, FlatInput, FlatType } from "@/types/rental"
import { Plus, Trash2, Receipt, Home, Wallet, AlertCircle, Edit2, Check, X, Loader2 } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

interface SettingsPageProps {
  flats: Flat[]
  /** Flat types that can be chosen (from the database). */
  flatTypes: FlatType[]
  expenseTypes: ExpenseType[]
  incomeTypes: IncomeType[]
  onAddExpenseType: (label: string) => Promise<void>
  onRemoveExpenseType: (typeId: string) => Promise<void>
  onAddIncomeType: (label: string) => Promise<void>
  onRemoveIncomeType: (typeId: string) => Promise<void>
  onAddFlat: (flat: FlatInput) => Promise<void>
  onRemoveFlat: (flatId: string) => Promise<void>
  onEditFlat: (flatId: string, updates: FlatInput) => Promise<void>
}

export function SettingsPage({ 
  flats,
  flatTypes,
  expenseTypes,
  incomeTypes,
  onAddExpenseType,
  onRemoveExpenseType,
  onAddIncomeType,
  onRemoveIncomeType,
  onAddFlat, 
  onRemoveFlat,
  onEditFlat 
}: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<'expenses' | 'income' | 'flats'>('flats')
  
  return (
    <div className="space-y-5">
      {/* Tab Buttons */}
      <div className="flex gap-2">
        <Button
          variant={activeTab === 'flats' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('flats')}
          className="h-8 text-xs"
        >
          <Home className="h-3.5 w-3.5 mr-1.5" />
          Flats Management
        </Button>
        <Button
          variant={activeTab === 'expenses' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('expenses')}
          className="h-8 text-xs"
        >
          <Receipt className="h-3.5 w-3.5 mr-1.5" />
          Expense Types
        </Button>
        <Button
          variant={activeTab === 'income' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('income')}
          className="h-8 text-xs"
        >
          <Wallet className="h-3.5 w-3.5 mr-1.5" />
          Income Types
        </Button>
      </div>

      {activeTab === 'flats' ? (
        <FlatsManagement 
          flats={flats} 
          flatTypes={flatTypes}
          onAddFlat={onAddFlat} 
          onRemoveFlat={onRemoveFlat}
          onEditFlat={onEditFlat}
        />
      ) : activeTab === 'income' ? (
        <IncomeTypeManager
          types={incomeTypes}
          onAdd={onAddIncomeType}
          onRemove={onRemoveIncomeType}
        />
      ) : (
        <ExpenseTypesManagement
          types={expenseTypes}
          onAdd={onAddExpenseType}
          onRemove={onRemoveExpenseType}
        />
      )}
    </div>
  )
}

interface FlatsManagementProps {
  flats: Flat[]
  flatTypes: FlatType[]
  onAddFlat: (flat: FlatInput) => Promise<void>
  onRemoveFlat: (flatId: string) => Promise<void>
  onEditFlat: (flatId: string, updates: FlatInput) => Promise<void>
}

interface FlatForm {
  flatNumber: string
  floor: number
  flatTypeId: string
  monthlyRent: number
  tenantName: string
  tenantPhone: string
}

const toFlatInput = (form: FlatForm): FlatInput => ({
  flatNumber: form.flatNumber.trim(),
  floor: form.floor,
  flatTypeId: form.flatTypeId,
  monthlyRent: form.monthlyRent,
  // A flat with a tenant name counts as occupied.
  tenantName: form.tenantName.trim() || null,
  tenantPhone: form.tenantPhone.trim() || null,
})

function FlatsManagement({ flats, flatTypes, onAddFlat, onRemoveFlat, onEditFlat }: FlatsManagementProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingFlatId, setEditingFlatId] = useState<string | null>(null)
  const [editData, setEditData] = useState<FlatForm | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [addError, setAddError] = useState("")
  const [listError, setListError] = useState("")

  const emptyFlat = (): FlatForm => ({
    flatNumber: '',
    floor: 1,
    flatTypeId: '',
    monthlyRent: 50000,
    tenantName: '',
    tenantPhone: '',
  })
  const [newFlat, setNewFlat] = useState<FlatForm>(emptyFlat)

  // The first flat type is preselected.
  const newFlatTypeId = newFlat.flatTypeId || flatTypes[0]?.id || ''

  const handleAddFlat = async () => {
    if (isBusy) return
    if (!newFlat.flatNumber.trim()) {
      setAddError("Enter a flat number")
      return
    }
    if (!newFlatTypeId) {
      setAddError("Choose a flat type")
      return
    }

    setIsBusy(true)
    setAddError("")
    try {
      await onAddFlat(toFlatInput({ ...newFlat, flatTypeId: newFlatTypeId }))
      setNewFlat(emptyFlat())
      setShowAddForm(false)
    } catch (error) {
      setAddError(errorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  const startEditing = (flat: Flat) => {
    setListError("")
    setEditingFlatId(flat.id)
    setEditData({
      flatNumber: flat.flatNumber,
      floor: flat.floor,
      flatTypeId: flat.flatType.id,
      monthlyRent: flat.monthlyRent,
      tenantName: flat.tenantName || '',
      tenantPhone: flat.tenantPhone || '',
    })
  }

  const cancelEditing = () => {
    setEditingFlatId(null)
    setEditData(null)
    setListError("")
  }

  const saveEditing = async (flatId: string) => {
    if (isBusy || !editData) return
    if (!editData.flatNumber.trim()) {
      setListError("Enter a flat number")
      return
    }

    setIsBusy(true)
    setListError("")
    try {
      await onEditFlat(flatId, toFlatInput(editData))
      setEditingFlatId(null)
      setEditData(null)
    } catch (error) {
      setListError(errorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  const handleRemoveFlat = async (flat: Flat) => {
    if (isBusy) return
    const confirmed = window.confirm(
      `Remove Flat ${flat.flatNumber}? It will no longer be listed. Its rent history and income entries are kept.`
    )
    if (!confirmed) return

    setIsBusy(true)
    setListError("")
    try {
      await onRemoveFlat(flat.id)
    } catch (error) {
      setListError(errorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Add Flat Button */}
      <div className="flex justify-end">
        <Button 
          size="sm" 
          onClick={() => {
            setAddError("")
            setShowAddForm(!showAddForm)
          }}
          className="h-8 text-xs"
        >
          <Plus className="h-3.5 w-3.5 mr-1.5" />
          Add Flat
        </Button>
      </div>

      {/* Add Flat Form */}
      {showAddForm && (
        <Card>
          <CardHeader className="pb-3 pt-4 px-4">
            <CardTitle className="text-sm">Add New Flat</CardTitle>
            <CardDescription className="text-xs">Enter flat details</CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Flat Number *</Label>
                <Input
                  placeholder="e.g., 101"
                  value={newFlat.flatNumber}
                  onChange={(e) => setNewFlat({ ...newFlat, flatNumber: e.target.value })}
                  className="h-9 text-sm"
                  maxLength={20}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Floor</Label>
                <Input
                  type="number"
                  min={0}
                  value={newFlat.floor}
                  onChange={(e) => setNewFlat({ ...newFlat, floor: parseInt(e.target.value) || 0 })}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Type</Label>
                <Select
                  value={newFlatTypeId}
                  onValueChange={(value) => setNewFlat({ ...newFlat, flatTypeId: value })}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {flatTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id} className="text-sm">
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Monthly Rent (PKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={newFlat.monthlyRent}
                  onChange={(e) => setNewFlat({ ...newFlat, monthlyRent: parseFloat(e.target.value) || 0 })}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Tenant Name</Label>
                <Input
                  placeholder="Optional"
                  value={newFlat.tenantName}
                  onChange={(e) => setNewFlat({ ...newFlat, tenantName: e.target.value })}
                  className="h-9 text-sm"
                  maxLength={120}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Tenant Phone</Label>
                <Input
                  placeholder="Optional"
                  value={newFlat.tenantPhone}
                  onChange={(e) => setNewFlat({ ...newFlat, tenantPhone: e.target.value })}
                  className="h-9 text-sm"
                  maxLength={30}
                />
              </div>
            </div>
            {addError && <p role="alert" className="text-xs text-destructive mt-3">{addError}</p>}
            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddForm(false)}
                className="h-8 text-xs"
                disabled={isBusy}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={handleAddFlat} className="h-8 text-xs" disabled={isBusy}>
                {isBusy && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                Add Flat
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Existing Flats */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <span className="flex h-1.5 w-1.5 rounded-full bg-primary" />
            Existing Flats
            <span className="text-[10px] font-normal text-muted-foreground ml-auto">
              {flats.length} flats
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {listError && <p role="alert" className="text-xs text-destructive mb-3">{listError}</p>}
          {flats.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Home className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No flats added yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {flats.map((flat) => (
                <div key={flat.id}>
                  {editingFlatId === flat.id && editData ? (
                    // Edit Mode
                    <div className="p-3 rounded-lg border border-primary bg-primary/5">
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-3">
                        <div className="space-y-1">
                          <Label className="text-[10px] text-muted-foreground">Flat #</Label>
                          <Input
                            value={editData.flatNumber}
                            onChange={(e) => setEditData({ ...editData, flatNumber: e.target.value })}
                            className="h-8 text-xs"
                            maxLength={20}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] text-muted-foreground">Floor</Label>
                          <Input
                            type="number"
                            min={0}
                            value={editData.floor}
                            onChange={(e) => setEditData({ ...editData, floor: parseInt(e.target.value) || 0 })}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] text-muted-foreground">Type</Label>
                          <Select
                            value={editData.flatTypeId}
                            onValueChange={(value) => setEditData({ ...editData, flatTypeId: value })}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {/* The flat's current type stays selectable even if it is no longer offered. */}
                              {(flatTypes.some((type) => type.id === flat.flatType.id)
                                ? flatTypes
                                : [...flatTypes, flat.flatType]
                              ).map((type) => (
                                <SelectItem key={type.id} value={type.id} className="text-xs">
                                  {type.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] text-muted-foreground">Rent (PKR)</Label>
                          <Input
                            type="number"
                            min={0}
                            value={editData.monthlyRent}
                            onChange={(e) => setEditData({ ...editData, monthlyRent: parseFloat(e.target.value) || 0 })}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] text-muted-foreground">Tenant</Label>
                          <Input
                            value={editData.tenantName}
                            onChange={(e) => setEditData({ ...editData, tenantName: e.target.value })}
                            placeholder="Optional"
                            className="h-8 text-xs"
                            maxLength={120}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] text-muted-foreground">Phone</Label>
                          <Input
                            value={editData.tenantPhone}
                            onChange={(e) => setEditData({ ...editData, tenantPhone: e.target.value })}
                            placeholder="Optional"
                            className="h-8 text-xs"
                            maxLength={30}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={cancelEditing} className="h-7 text-xs" disabled={isBusy}>
                          <X className="h-3 w-3 mr-1" />
                          Cancel
                        </Button>
                        <Button size="sm" onClick={() => saveEditing(flat.id)} className="h-7 text-xs" disabled={isBusy}>
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Check className="h-3 w-3 mr-1" />
                          )}
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // View Mode
                    <div className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs">
                          {flat.flatNumber}
                        </div>
                        <div>
                          <p className="text-sm font-medium">Flat {flat.flatNumber}</p>
                          <p className="text-[10px] text-muted-foreground">
                            Floor {flat.floor} • {flat.flatType.label} • {formatCurrency(flat.monthlyRent)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {flat.tenantName && (
                          <span className="text-[10px] text-muted-foreground hidden sm:block">
                            {flat.tenantName}
                          </span>
                        )}
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${flat.isOccupied ? 'bg-primary/10 text-primary' : 'bg-[hsl(36,36%,94%)] text-[hsl(32,36%,34%)]'}`}>
                          {flat.isOccupied ? 'Occupied' : 'Vacant'}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing(flat)}
                          disabled={isBusy}
                          aria-label={`Edit flat ${flat.flatNumber}`}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveFlat(flat)}
                          disabled={isBusy}
                          aria-label={`Remove flat ${flat.flatNumber}`}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

interface ExpenseTypesManagementProps {
  /** Built-in and custom expense types of this building (from the database). */
  types: ExpenseType[]
  onAdd: (label: string) => Promise<void>
  onRemove: (typeId: string) => Promise<void>
}

function ExpenseTypesManagement({ types, onAdd, onRemove }: ExpenseTypesManagementProps) {
  const [newType, setNewType] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const defaultTypes = types.filter((type) => type.isSystem)
  const customTypes = types.filter((type) => !type.isSystem)

  const handleAddType = async () => {
    if (isBusy) return
    const label = newType.trim()
    if (!label) {
      setError("Enter a type name")
      return
    }
    if (types.some((type) => type.label.toLowerCase() === label.toLowerCase())) {
      setError("That type already exists")
      return
    }

    setIsBusy(true)
    setError('')
    try {
      await onAdd(label)
      setNewType('')
    } catch (addError) {
      setError(errorMessage(addError))
    } finally {
      setIsBusy(false)
    }
  }

  const handleRemoveType = async (typeId: string) => {
    if (isBusy) return
    setIsBusy(true)
    setError('')
    try {
      await onRemove(typeId)
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Default Expense Types */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <span className="flex h-1.5 w-1.5 rounded-full bg-primary" />
            Default Expense Types
          </CardTitle>
          <CardDescription className="text-xs">
            These are the default expense categories
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex flex-wrap gap-2">
            {defaultTypes.map((cat) => (
              <span 
                key={cat.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                style={{ backgroundColor: cat.bgColor, color: cat.color }}
              >
                <span>{cat.icon}</span>
                {cat.label}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Custom Expense Types */}
      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <span className="flex h-1.5 w-1.5 rounded-full bg-primary" />
            Custom Expense Types
          </CardTitle>
          <CardDescription className="text-xs">
            Add custom expense categories for this building. Removing a type keeps
            the expenses already recorded under it.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex gap-2 mb-4">
            <Input
              placeholder="Enter new expense type..."
              value={newType}
              onChange={(e) => {
                setNewType(e.target.value)
                if (error) setError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddType()
                }
              }}
              className="h-9 text-sm flex-1"
              maxLength={60}
              disabled={isBusy}
            />
            <Button size="sm" onClick={handleAddType} className="h-9" disabled={isBusy} aria-label="Add expense type">
              {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </Button>
          </div>

          {error && <p role="alert" className="text-xs text-destructive mb-3">{error}</p>}

          {customTypes.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <AlertCircle className="h-6 w-6 mx-auto mb-2 opacity-50" />
              <p className="text-xs">No custom types added</p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {customTypes.map((type) => (
                <span 
                  key={type.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium"
                  style={{ backgroundColor: type.bgColor, color: type.color }}
                >
                  <span>{type.icon}</span>
                  {type.label}
                  <button
                    type="button"
                    onClick={() => handleRemoveType(type.id)}
                    disabled={isBusy}
                    aria-label={`Remove ${type.label}`}
                    className="ml-1 hover:text-destructive disabled:opacity-50"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
