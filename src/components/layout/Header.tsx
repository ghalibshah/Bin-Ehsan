"use client"

import { useEffect, useMemo, useState } from "react"
import { Building2, ChevronDown, LogOut } from "lucide-react"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import type { Building } from "@/types/building"

interface HeaderProps {
  building?: Building
  onSwitchBuilding?: () => void
}

export function Header({ building, onSwitchBuilding }: HeaderProps) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), [])
  const [email, setEmail] = useState<string | null>(null)
  const [isSigningOut, setIsSigningOut] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setEmail(data.session?.user.email ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [supabase])

  const handleSignOut = async () => {
    if (!supabase || isSigningOut) return
    setIsSigningOut(true)
    try {
      await supabase.auth.signOut()
    } finally {
      // Full page load so the server sees that the session is gone.
      window.location.assign("/login")
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex h-12 items-center justify-between">
          {/* Logo & Branding */}
          <div className="flex items-center gap-2">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-md text-primary-foreground cursor-pointer"
              style={{ backgroundColor: building?.markColor || "hsl(152, 16%, 22%)" }}
              onClick={onSwitchBuilding}
            >
              <Building2 className="h-4 w-4" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm font-bold leading-tight text-foreground tracking-tight">
                {building?.name || "Bin Ehsan Building"}
              </h1>
              <p className="text-[10px] text-muted-foreground leading-tight">
                Building management
              </p>
            </div>
          </div>

          {/* Building Switcher & User */}
          <div className="flex items-center gap-3">
            {building && onSwitchBuilding && (
              <button
                onClick={onSwitchBuilding}
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border hover:bg-secondary transition-colors text-xs"
              >
                <span className="text-muted-foreground">Switch</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
            )}
            {email && (
              <div className="hidden sm:block text-right">
                <p className="text-xs font-medium text-foreground max-w-[200px] truncate">{email}</p>
                <p className="text-[10px] text-muted-foreground">Signed in</p>
              </div>
            )}
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="flex h-8 items-center gap-1.5 rounded-full bg-secondary px-3 text-xs text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors disabled:opacity-50"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
