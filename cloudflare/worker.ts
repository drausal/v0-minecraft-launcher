// Cloudflare Worker for minecraft.on.tires.
// The pages are a static export (out/, served as Workers static assets).
// This file answers /api/* with the same behaviour as app/api/**/route.ts on Vercel.
// Unlike the Vercel routes, it has no fallback password or JWT secret: if a secret
// is missing, login and every server call fail instead of using a public default.
import { SignJWT, jwtVerify } from "jose"

interface Env {
  ASSETS: Fetcher
  JWT_SECRET?: string
  AUTH_PASSWORD?: string
  VULTR_API_KEY?: string
  VULTR_INSTANCE_ID?: string
}

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...NO_STORE, ...headers },
  })
}

function secretKey(env: Env): Uint8Array | null {
  return env.JWT_SECRET ? new TextEncoder().encode(env.JWT_SECRET) : null
}

async function bearerValid(request: Request, env: Env): Promise<boolean> {
  const header = request.headers.get("authorization")
  if (!header || !header.startsWith("Bearer ")) return false
  const key = secretKey(env)
  if (!key) return false
  try {
    await jwtVerify(header.substring(7), key)
    return true
  } catch {
    return false
  }
}

// Constant-time string compare (the Vercel version used ===).
function sameString(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a)
  const eb = new TextEncoder().encode(b)
  let diff = ea.length ^ eb.length
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0)
  return diff === 0
}

async function login(request: Request, env: Env): Promise<Response> {
  let body: { password?: string; rememberMe?: boolean }
  try {
    body = await request.json()
  } catch {
    return json({ error: "Internal server error" }, 500)
  }
  if (!body.password) return json({ error: "Password is required" }, 400)
  const key = secretKey(env)
  if (!env.AUTH_PASSWORD || !key) {
    console.error("login: AUTH_PASSWORD or JWT_SECRET is not set")
    return json({ error: "Internal server error" }, 500)
  }
  if (!sameString(body.password, env.AUTH_PASSWORD)) return json({ error: "Invalid password" }, 401)
  const token = await new SignJWT({ authenticated: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(body.rememberMe ? "30d" : "24h")
    .sign(key)
  return json({ success: true, token })
}

function logout(): Response {
  return json({ success: true }, 200, {
    "Set-Cookie": "auth-token=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
  })
}

async function session(request: Request, env: Env): Promise<Response> {
  const header = request.headers.get("authorization")
  if (!header || !header.startsWith("Bearer ")) return json({ authenticated: false }, 401)
  if (await bearerValid(request, env)) return json({ authenticated: true })
  return json({ authenticated: false, error: "Token expired or invalid" }, 401)
}

const MISSING_CONFIG =
  "Server configuration missing. Please add VULTR_API_KEY and VULTR_INSTANCE_ID environment variables."

async function serverRoute(action: string, request: Request, env: Env): Promise<Response> {
  // Same check the Vercel middleware made, with the same messages.
  const header = request.headers.get("authorization")
  if (!header || !header.startsWith("Bearer ")) return json({ error: "Unauthorized - No token provided" }, 401)
  if (!(await bearerValid(request, env))) return json({ error: "Unauthorized - Invalid token" }, 401)

  const apiKey = env.VULTR_API_KEY
  const instanceId = env.VULTR_INSTANCE_ID
  if (!apiKey || !instanceId) return json({ error: MISSING_CONFIG }, 500)
  const base = `https://api.vultr.com/v2/instances/${encodeURIComponent(instanceId)}`

  if (action === "status" && request.method === "GET") {
    const res = await fetch(base, {
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    })
    if (!res.ok) {
      console.error("Vultr status error", res.status)
      return json({ error: "Failed to fetch server status from Vultr" }, res.status)
    }
    const data = (await res.json()) as { instance?: { power_status?: string; main_ip?: string } }
    const powerStatus = data.instance?.power_status || "unknown"
    let status: "active" | "stopped" | "loading" | "unknown" = "unknown"
    if (powerStatus === "running") status = "active"
    else if (powerStatus === "stopped") status = "stopped"
    else if (powerStatus === "starting" || powerStatus === "stopping") status = "loading"
    return json({ status, rawStatus: powerStatus, instanceId, ipAddress: data.instance?.main_ip || null })
  }

  if (action === "start" && request.method === "POST") {
    const res = await fetch(`${base}/start`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    })
    if (!res.ok) {
      console.error("Vultr start error", res.status)
      return json({ error: "Failed to start server" }, res.status)
    }
    return json({ success: true, message: "Server start command sent successfully" })
  }

  if (action === "stop" && request.method === "POST") {
    const res = await fetch(`${base}/halt`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
    })
    if (!res.ok) return json({ error: "Failed to stop server" }, res.status)
    return json({ success: true })
  }

  return json({ error: "Not found" }, 404)
}

async function api(request: Request, env: Env, path: string): Promise<Response> {
  try {
    if (path === "/api/auth/login" && request.method === "POST") return await login(request, env)
    if (path === "/api/auth/logout" && request.method === "POST") return logout()
    if (path === "/api/auth/session" && request.method === "GET") return await session(request, env)
    const m = path.match(/^\/api\/server\/([a-z]+)\/?$/)
    if (m) return await serverRoute(m[1], request, env)
    return json({ error: "Not found" }, 404)
  } catch (err) {
    console.error("api error", path, err instanceof Error ? err.message : err)
    return json({ error: "Internal server error" }, 500)
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith("/api/")) return api(request, env, url.pathname)
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
