import { NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  try {
    // Get environment variables
    const vultrApiKey = process.env.VULTR_API_KEY
    const instanceId = process.env.VULTR_INSTANCE_ID

    const authHeader = request.headers.get("authorization")
    console.log("[v0] Start route: Auth header present?", !!authHeader)
    console.log("[v0] Start route: Auth header format valid?", authHeader?.startsWith("Bearer "))

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("[v0] Start route: Unauthorized - missing or invalid auth header")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.substring(7)
    console.log("[v0] Start route: Token extracted (first 10 chars):", token.substring(0, 10) + "...")

    const payload = await verifyToken(token)
    console.log("[v0] Start route: Token verification result:", !!payload)

    if (!payload) {
      console.log("[v0] Start route: Token verification failed")
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }

    console.log("[v0] Start route: Authentication successful, proceeding with server start")

    if (!vultrApiKey || !instanceId) {
      return NextResponse.json(
        {
          error: "Server configuration missing. Please add VULTR_API_KEY and VULTR_INSTANCE_ID environment variables.",
        },
        { status: 500 },
      )
    }

    // Call Vultr API to start the instance
    const response = await fetch(`https://api.vultr.com/v2/instances/${instanceId}/start`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${vultrApiKey}`,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[v0] Vultr API error:", errorData)
      return NextResponse.json({ error: "Failed to start server" }, { status: response.status })
    }

    return NextResponse.json({
      success: true,
      message: "Server start command sent successfully",
    })
  } catch (error) {
    console.error("[v0] Error in start route:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
