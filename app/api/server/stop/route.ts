import { NextResponse } from "next/server"

export async function POST() {
  try {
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
