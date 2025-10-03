"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { ServerControlPanel } from "@/components/server-control-panel"
import { Server, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DashboardPage() {
  const router = useRouter()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem("authenticated")
    if (!isAuthenticated) {
      router.push("/")
    }
  }, [router])

  const handleLogout = () => {
    sessionStorage.removeItem("authenticated")
    router.push("/")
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
