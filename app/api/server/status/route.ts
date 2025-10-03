import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Get environment variables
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

    // Call Vultr API to get instance status
    const apiUrl = `https://api.vultr.com/v2/instances/${instanceId}`

    const response = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${vultrApiKey}`,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[v0] Vultr API error response:", errorData)
      return NextResponse.json({ error: "Failed to fetch server status from Vultr" }, { status: response.status })
    }

    const data = await response.json()

    const powerStatus = data.instance?.power_status || "unknown"
    const mainIp = data.instance?.main_ip || null

    // Map Vultr power_status to our status
    let status: "active" | "stopped" | "loading" | "unknown" = "unknown"
    if (powerStatus === "running") {
      status = "active"
    } else if (powerStatus === "stopped") {
      status = "stopped"
    } else if (powerStatus === "starting" || powerStatus === "stopping") {
      status = "loading"
    }

    return NextResponse.json({
      status,
      rawStatus: powerStatus,
      instanceId,
      ipAddress: mainIp,
    })
  } catch (error) {
    console.error("[v0] Error in status route:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
