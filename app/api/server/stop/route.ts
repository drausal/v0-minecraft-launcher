import { NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization")
    console.log("[v0] Stop route: Auth header present?", !!authHeader)
    console.log("[v0] Stop route: Auth header format valid?", authHeader?.startsWith("Bearer "))

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log("[v0] Stop route: Unauthorized - missing or invalid auth header")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.substring(7)
    console.log("[v0] Stop route: Token extracted (first 10 chars):", token.substring(0, 10) + "...")

    const payload = await verifyToken(token)
    console.log("[v0] Stop route: Token verification result:", !!payload)

    if (!payload) {
      console.log("[v0] Stop route: Token verification failed")
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }

    console.log("[v0] Stop route: Authentication successful, proceeding with server stop")

    const vultrApiKey = process.env.VULTR_API_KEY
    const instanceId = process.env.VULTR_INSTANCE_ID

    if (!vultrApiKey || !instanceId) {
      return NextResponse.json(
        {
          error: "Server configuration missing. Please add VULTR_API_KEY and VULTR_INSTANCE_ID environment variables.",
        },
        { status: 500 },
      )
    }

    const response = await fetch(`https://api.vultr.com/v2/instances/${instanceId}/halt`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${vultrApiKey}`,
      },
    })

    if (!response.ok) {
      return NextResponse.json({ error: "Failed to stop server" }, { status: response.status })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to stop server" },
      { status: 500 },
    )
  }
}
