import { NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization")
    console.log("[v0] Status route: Auth header present?", !!authHeader)
    console.log("[v0] Status route: Auth header format valid?", authHeader?.startsWith("Bearer "))

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("[v0] Status route: Unauthorized - missing or invalid auth header")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.substring(7)
    console.log("[v0] Status route: Token extracted (first 10 chars):", token.substring(0, 10) + "...")

    const payload = await verifyToken(token)
    console.log("[v0] Status route: Token verification result:", !!payload)

    if (!payload) {
      console.log("[v0] Status route: Token verification failed")
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }

    console.log("[v0] Status route: Authentication successful, proceeding with request")
    console.log("[v0] Status route: Starting")

    const vultrApiKey = process.env.VULTR_API_KEY
    const instanceId = process.env.VULTR_INSTANCE_ID

    console.log("[v0] Status route: VULTR_API_KEY present?", !!vultrApiKey)
    console.log("[v0] Status route: VULTR_INSTANCE_ID present?", !!instanceId)

    if (!vultrApiKey || !instanceId) {
      console.log("[v0] Status route: Missing environment variables")
      return NextResponse.json(
        {
          error: "Server configuration missing. Please add VULTR_API_KEY and VULTR_INSTANCE_ID environment variables.",
        },
        { status: 500 },
      )
    }

    console.log("[v0] Status route: Calling Vultr API")

    const apiUrl = `https://api.vultr.com/v2/instances/${instanceId}`

    const response = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${vultrApiKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })

    console.log("[v0] Status route: Vultr API response status", response.status)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[v0] Vultr API error response:", errorData)
      return NextResponse.json({ error: "Failed to fetch server status from Vultr" }, { status: response.status })
    }

    const data = await response.json()

    console.log("[v0] Status route: Full Vultr API response:", JSON.stringify(data, null, 2))

    const powerStatus = data.instance?.power_status || "unknown"
    const mainIp = data.instance?.main_ip || null

    console.log("[v0] Status route: Power status", powerStatus, "IP", mainIp)

    let status: "active" | "stopped" | "loading" | "unknown" = "unknown"
    if (powerStatus === "running") {
      status = "active"
    } else if (powerStatus === "stopped") {
      status = "stopped"
    } else if (powerStatus === "starting" || powerStatus === "stopping") {
      status = "loading"
    }

    return NextResponse.json(
      {
        status,
        rawStatus: powerStatus,
        instanceId,
        ipAddress: mainIp,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      },
    )
  } catch (error) {
    console.error("[v0] Error in status route:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
