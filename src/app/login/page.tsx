"use client"

import { useMemo, useState } from "react"
import { Building2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

export default function LoginPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), [])
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!supabase) return

    if (!email.trim() || !password) {
      setError("Enter your email and password")
      return
    }

    setIsSubmitting(true)
    setError("")
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) {
        setError(
          signInError.code === "invalid_credentials"
            ? "Wrong email or password"
            : signInError.message
        )
        setIsSubmitting(false)
        return
      }
      // Full page load so the server sees the new session cookie.
      window.location.assign("/")
    } catch {
      setError("Could not reach the server. Check your connection and try again.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-primary mb-4">
            <Building2 className="h-5 w-5 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-semibold text-foreground tracking-tight">
            Bin Ehsan Building
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Sign in to manage your buildings</p>
        </div>

        <div className="rounded-xl bg-card border border-border shadow-soft p-6">
          {!supabase ? (
            <div className="space-y-2 text-sm">
              <p className="font-medium text-foreground">Supabase is not connected yet</p>
              <p className="text-muted-foreground">
                Copy <code className="font-mono text-xs">.env.example</code> to{" "}
                <code className="font-mono text-xs">.env.local</code>, fill in your project URL
                and anon key, then restart the dev server.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError("")
                  }}
                  className="h-10"
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (error) setError("")
                  }}
                  className="h-10"
                  disabled={isSubmitting}
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-destructive">
                  {error}
                </p>
              )}

              <Button type="submit" disabled={isSubmitting} className="w-full h-10">
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Accounts are created by the administrator.
        </p>
      </div>
    </div>
  )
}
