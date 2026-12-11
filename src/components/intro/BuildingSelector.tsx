"use client"

import { useState } from "react"
import { AlertCircle, Building2, ChevronRight, MapPin, Users, Calendar, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Building } from "@/types/building"

interface BuildingSelectorProps {
  buildings: Building[]
  isLoading: boolean
  error: string | null
  onRetry: () => void
  onSelect: (building: Building) => void
}

export function BuildingSelector({ buildings, isLoading, error, onRetry, onSelect }: BuildingSelectorProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  return (
    <div className="min-h-screen bg-background">
      {/* Background pattern */}
      <div 
        className="fixed inset-0 opacity-[0.015]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, rgba(0,0,0,0.3) 1px, transparent 0)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 container mx-auto px-4 py-6 lg:py-10">
        {/* Header */}
        <div className="text-center mb-8 lg:mb-10">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-primary mb-4">
            <Building2 className="h-5 w-5 text-primary-foreground" />
          </div>
          <h1 className="text-xl md:text-2xl font-semibold text-foreground tracking-tight mb-2">
            Select Your Building
          </h1>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Choose which building you want to manage
          </p>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mb-3" />
            <p className="text-sm">Loading buildings...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="h-6 w-6 text-destructive mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">Could not load the buildings</p>
            <p className="text-sm text-muted-foreground mb-4 max-w-sm">{error}</p>
            <Button size="sm" variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : buildings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Building2 className="h-6 w-6 text-muted-foreground mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">No buildings yet</p>
            <p className="text-sm text-muted-foreground max-w-sm">
              Buildings are added in the database. Run the seed file in supabase/migrations to create them.
            </p>
          </div>
        ) : (
          /* Building Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10 max-w-6xl mx-auto">
            {buildings.map((building, index) => {
              const isHovered = hoveredId === building.id
              
              return (
                <button
                  key={building.id}
                  onClick={() => onSelect(building)}
                  onMouseEnter={() => setHoveredId(building.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="group relative text-left"
                  style={{
                    animation: `slideUp 0.6s ease-out forwards`,
                    animationDelay: `${index * 100}ms`,
                    opacity: 0,
                  }}
                >
                  {/* Card */}
                  <div 
                    className={`relative overflow-hidden rounded-xl bg-card border p-7 lg:p-9 transition-all duration-300 ${
                      isHovered 
                        ? 'shadow-soft-lg border-foreground/20' 
                        : 'shadow-soft border-border'
                    }`}
                  >
                    <div
                      className="absolute top-0 left-0 right-0 h-1"
                      style={{ backgroundColor: building.markColor }}
                    />

                    <div
                      className="mb-6 inline-flex items-center justify-center w-14 h-14 rounded-md text-primary-foreground"
                      style={{ backgroundColor: building.markColor }}
                    >
                      <Building2 className="h-7 w-7" />
                    </div>

                    <h3 className="text-2xl font-semibold text-foreground mb-3">
                      {building.name}
                    </h3>

                    <div className="space-y-2.5 mb-7">
                      {building.address && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          {building.address}
                        </div>
                      )}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Users className="h-4 w-4" />
                          {building.units} {building.units === 1 ? 'Unit' : 'Units'}
                        </div>
                        {building.establishedYear && (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-4 w-4" />
                            Est. {building.establishedYear}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-5 border-t border-border">
                      <span className="text-sm font-medium text-foreground">
                        Open dashboard
                      </span>
                      <div
                        className={`flex items-center justify-center w-8 h-8 rounded-full text-primary-foreground transition-transform duration-300 ${
                          isHovered ? 'translate-x-1' : ''
                        }`}
                        style={{ backgroundColor: building.markColor }}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Footer note */}
        <p className="text-center text-sm text-muted-foreground mt-12">
          Bin Ehsan Building Management System v1.0
        </p>
      </div>

      <style jsx>{`
        @keyframes slideUp {
          0% {
            opacity: 0;
            transform: translateY(30px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}
