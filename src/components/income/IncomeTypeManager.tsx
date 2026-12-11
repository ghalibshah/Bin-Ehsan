"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { errorMessage } from "@/lib/api"
import type { IncomeType } from "@/types/income"
import { Loader2, Plus, X } from "lucide-react"

interface IncomeTypeManagerProps {
  /** Built-in and custom income types of this building (from the database). */
  types: IncomeType[]
  onAdd: (label: string) => Promise<void>
  onRemove: (typeId: string) => Promise<void>
}

export function IncomeTypeManager({ types, onAdd, onRemove }: IncomeTypeManagerProps) {
  const [draft, setDraft] = useState("")
  const [error, setError] = useState("")
  const [isBusy, setIsBusy] = useState(false)

  const handleAdd = async () => {
    if (isBusy) return
    const label = draft.trim()
    if (!label) {
      setError("Enter a type name")
      return
    }
    const exists = types.some((type) => type.label.toLowerCase() === label.toLowerCase())
    if (exists) {
      setError("That type already exists")
      return
    }

    setIsBusy(true)
    setError("")
    try {
      await onAdd(label)
      setDraft("")
    } catch (addError) {
      setError(errorMessage(addError))
    } finally {
      setIsBusy(false)
    }
  }

  const handleRemove = async (typeId: string) => {
    if (isBusy) return
    setIsBusy(true)
    setError("")
    try {
      await onRemove(typeId)
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-semibold">Income types</CardTitle>
        <CardDescription className="text-xs">
          Built-in types stay in place. Add a type when you need one that is not listed.
          Removing a type keeps the entries already recorded under it.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {types.map((type) => (
            <span
              key={type.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium"
              style={{ backgroundColor: type.bgColor, color: type.color }}
            >
              {type.label}
              {!type.isSystem && (
                <button
                  type="button"
                  onClick={() => handleRemove(type.id)}
                  disabled={isBusy}
                  className="rounded-sm hover:text-destructive disabled:opacity-50"
                  aria-label={`Remove ${type.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              if (error) setError("")
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                handleAdd()
              }
            }}
            placeholder="New income type"
            className="h-9 text-sm"
            maxLength={60}
            disabled={isBusy}
          />
          <Button type="button" size="sm" onClick={handleAdd} className="h-9" disabled={isBusy}>
            {isBusy ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5 mr-1.5" />
            )}
            Add type
          </Button>
        </div>
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      </CardContent>
    </Card>
  )
}
