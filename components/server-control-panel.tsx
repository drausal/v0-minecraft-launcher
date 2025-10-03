"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { Power, RefreshCw, Server, Activity, AlertCircle, CheckCircle2, Copy } from "lucide-react"

type ServerStatus = "active" | "stopped" | "loading" | "unknown"

interface ServerState {
  status: ServerStatus
  lastChecked: Date | null
  ipAddress: string | null
}

interface ServerControlPanelProps {
  isOnline: boolean
}

export function ServerControlPanel({ isOnline }: ServerControlPanelProps) {
  const [serverState, setServerState] = useState<ServerState>({
    status: "unknown",
    lastChecked: null,
    ipAddress: null,
  })
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  // Fetch server status on mount
  useEffect(() => {
    fetchServerStatus()
  }, [])

  const fetchServerStatus = async () => {
    setIsLoading(true)
    try {
      const token = localStorage.getItem("auth-token") || sessionStorage.getItem("auth-token")
      if (!token) {
        throw new Error("No authentication token found")
      }

      const response = await fetch(`/api/server/status?t=${Date.now()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch server status")
      }

      setServerState({
        status: data.status,
        lastChecked: new Date(),
        ipAddress: data.ipAddress,
      })
    } catch (error) {
      console.error("[v0] Error fetching server status:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch server status",
        variant: "destructive",
      })
      setServerState((prev) => ({ ...prev, status: "unknown" }))
    } finally {
      setIsLoading(false)
    }
  }

  const handleServerAction = async (action: "start" | "stop") => {
    setIsLoading(true)
    setServerState((prev) => ({ ...prev, status: "loading" }))

    try {
      const token = localStorage.getItem("auth-token") || sessionStorage.getItem("auth-token")
      if (!token) {
        throw new Error("No authentication token found")
      }

      const response = await fetch(`/api/server/${action}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `Failed to ${action} server`)
      }

      toast({
        title: "Success",
        description: `Server ${action === "start" ? "started" : "stopped"} successfully`,
      })

      // Wait a moment then refresh status
      setTimeout(() => {
        fetchServerStatus()
      }, 2000)
    } catch (error) {
      console.error(`[v0] Error ${action}ing server:`, error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : `Failed to ${action} server`,
        variant: "destructive",
      })
      fetchServerStatus()
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusBadge = () => {
    switch (serverState.status) {
      case "active":
        return (
          <Badge className="gap-1 bg-primary/20 text-primary hover:bg-primary/30">
            <CheckCircle2 className="h-3 w-3" />
            Online
          </Badge>
        )
      case "stopped":
        return (
          <Badge variant="secondary" className="gap-1">
            <Power className="h-3 w-3" />
            Offline
          </Badge>
        )
      case "loading":
        return (
          <Badge variant="outline" className="gap-1">
            <RefreshCw className="h-3 w-3 animate-spin" />
            Loading
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="gap-1">
            <AlertCircle className="h-3 w-3" />
            Unknown
          </Badge>
        )
    }
  }

  const copyIpToClipboard = () => {
    if (serverState.ipAddress) {
      navigator.clipboard.writeText(serverState.ipAddress)
      toast({
        title: "Copied",
        description: "IP address copied to clipboard",
      })
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Server Status Card */}
      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-primary" />
              <CardTitle className="font-mono">Server Status</CardTitle>
            </div>
            {getStatusBadge()}
          </div>
          <CardDescription>Current state of your Minecraft server</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {serverState.ipAddress && (
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <div className="mb-1 text-xs font-medium text-muted-foreground">Server IP Address</div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm">{serverState.ipAddress}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={copyIpToClipboard}
                  className="h-8 w-8 p-0 hover:bg-muted"
                  title="Copy IP address"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="h-4 w-4" />
            <span>
              Last checked: {serverState.lastChecked ? serverState.lastChecked.toLocaleTimeString() : "Never"}
            </span>
          </div>

          <Button
            variant="outline"
            className="w-full gap-2 bg-transparent"
            onClick={fetchServerStatus}
            disabled={isLoading || !isOnline}
            title={!isOnline ? "Offline - Cannot refresh status" : "Refresh server status"}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh Status
          </Button>
        </CardContent>
      </Card>

      {/* Server Controls Card */}
      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Power className="h-5 w-5 text-primary" />
            <CardTitle className="font-mono">Server Controls</CardTitle>
          </div>
          <CardDescription>Start or stop your server instance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3">
            <Button
              className={`w-full gap-2 font-mono ${
                isLoading || serverState.status === "active" || !isOnline ? "cursor-not-allowed" : "cursor-pointer"
              }`}
              onClick={() => handleServerAction("start")}
              disabled={isLoading || serverState.status === "active" || !isOnline}
              title={!isOnline ? "Offline - Cannot start server" : serverState.status === "active" ? "Server is already running" : "Start the server"}
            >
              <Power className="h-4 w-4" />
              Start Server
            </Button>

            <Button
              variant="destructive"
              className={`w-full gap-2 font-mono ${
                isLoading || serverState.status === "stopped" || !isOnline ? "cursor-not-allowed" : "cursor-pointer"
              }`}
              onClick={() => handleServerAction("stop")}
              disabled={isLoading || serverState.status === "stopped" || !isOnline}
              title={!isOnline ? "Offline - Cannot stop server" : serverState.status === "stopped" ? "Server is already stopped" : "Stop the server"}
            >
              <Power className="h-4 w-4" />
              Stop Server
            </Button>
          </div>

          {serverState.status === "unknown" && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-sm">
                Unable to determine server status. Check your API configuration.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
