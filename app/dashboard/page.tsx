"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ServerControlPanel } from "@/components/server-control-panel"
import { Server, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DashboardPage() {
  const router = useRouter()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Check both localStorage and sessionStorage for token
        const token = localStorage.getItem("auth-token") || sessionStorage.getItem("auth-token")
        
        if (!token) {
          // No token found, redirect to login
          router.push("/")
          return
        }

        // Verify token with server
        const response = await fetch("/api/auth/session", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        
        if (!response.ok) {
          // Token is invalid or expired, clear storage and redirect
          localStorage.removeItem("auth-token")
          sessionStorage.removeItem("auth-token")
          router.push("/?error=session_expired")
        }
      } catch (error) {
        // Network or other error, clear storage and redirect
        console.error("Auth check error:", error)
        localStorage.removeItem("auth-token")
        sessionStorage.removeItem("auth-token")
        router.push("/?error=auth_failed")
      } finally {
        setIsChecking(false)
      }
    }

    checkAuth()
  }, [router])

  const handleLogout = async () => {
    try {
      localStorage.removeItem("auth-token")
      sessionStorage.removeItem("auth-token")
      await fetch("/api/auth/logout", {
        method: "POST",
      })
      router.push("/")
    } catch (error) {
      console.error("Logout error:", error)
      router.push("/")
    }
  }

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Verifying authentication...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Server className="h-6 w-6 text-primary" />
            <span className="font-mono text-lg font-semibold">Minecraft Control</span>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout} className="gap-2 bg-transparent">
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="mb-2 font-mono text-3xl font-bold">Server Dashboard</h1>
          <p className="text-muted-foreground">Manage your Minecraft Bedrock server on Vultr</p>
        </div>

        <ServerControlPanel />
      </main>
    </div>
  )
}
