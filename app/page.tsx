"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Server, Shield, Zap, Lock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function HomePage() {
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [keepLoggedIn, setKeepLoggedIn] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password,
          rememberMe: keepLoggedIn,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        if (keepLoggedIn) {
          localStorage.setItem("auth-token", data.token)
        } else {
          sessionStorage.setItem("auth-token", data.token)
        }
        router.push("/dashboard")
      } else {
        const data = await response.json()
        toast({
          title: "Authentication Failed",
          description: data.error || "Incorrect password. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to authenticate. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen flex-col">
        {/* Header */}
        <header className="border-b border-border bg-card">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <Server className="h-6 w-6 text-primary" />
              <span className="font-mono text-lg font-semibold">Minecraft Control</span>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="flex flex-1 flex-col items-center justify-center px-4">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8 text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-primary">
                <Zap className="h-4 w-4" />
                <span className="font-mono">Powered by Vultr API</span>
              </div>

              <h1 className="mb-4 text-balance font-mono text-4xl font-bold tracking-tight text-foreground">
                Control Your Minecraft Server
              </h1>

              <p className="mb-8 text-pretty leading-relaxed text-muted-foreground">
                Securely manage your Minecraft Bedrock server hosted on Vultr. Start, stop, and monitor your server with
                a single click.
              </p>
            </div>

            {/* Login Form */}
            <div className="rounded-lg border border-border bg-card p-6">
              <div className="mb-4 flex items-center gap-2">
                <Lock className="h-5 w-5 text-primary" />
                <h2 className="font-mono text-lg font-semibold">Authentication Required</h2>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-medium text-foreground">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="font-mono"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="keep-logged-in"
                    checked={keepLoggedIn}
                    onCheckedChange={(checked) => setKeepLoggedIn(checked === true)}
                  />
                  <label
                    htmlFor="keep-logged-in"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Keep me logged in
                  </label>
                </div>

                <Button type="submit" className="w-full gap-2 font-mono" disabled={isLoading}>
                  <Shield className="h-4 w-4" />
                  {isLoading ? "Authenticating..." : "Access Dashboard"}
                </Button>
              </form>
            </div>

            {/* Feature Cards */}
            <div className="mt-8 grid gap-4">
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Server className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="mb-1 font-mono text-sm font-semibold text-card-foreground">Real-time Control</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Start and stop your server instantly through the Vultr API
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Zap className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="mb-1 font-mono text-sm font-semibold text-card-foreground">Status Monitoring</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Monitor your server status and receive instant feedback
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-border py-6">
          <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
            <p className="mb-1 font-mono">Minecraft Bedrock Server Manager</p>
            <p className="font-mono">© {new Date().getFullYear()} Tech on Tires, LLC</p>
          </div>
        </footer>
      </div>
    </div>
  )
}
