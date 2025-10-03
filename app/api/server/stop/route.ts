import { NextResponse } from "next/server"

export async function POST() {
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

    // Call Vultr API to halt (stop) the instance
    const response = await fetch(`https://api.vultr.com/v2/instances/${instanceId}/halt`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${vultrApiKey}`,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[v0] Vultr API error:", errorData)
      return NextResponse.json({ error: "Failed to stop server" }, { status: response.status })
    }

    return NextResponse.json({
      success: true,
      message: "Server stop command sent successfully",
    })
  } catch (error) {
    console.error("[v0] Error in stop route:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
