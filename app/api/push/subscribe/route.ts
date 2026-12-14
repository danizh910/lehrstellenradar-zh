import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { pushSubscriptions } from '@/lib/db/schema'

// Push endpoints are HTTPS URLs of the browser vendor; keys are short base64url strings.
function isValidEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return false
  try { return new URL(endpoint).protocol === 'https:' } catch { return false }
}
const isValidKey = (k: unknown, max: number): k is string =>
  typeof k === 'string' && k.length > 0 && k.length <= max && /^[A-Za-z0-9_-]+=*$/.test(k)

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as {
      endpoint: string
      keys: { p256dh: string; auth: string }
    }

    if (!isValidEndpoint(body?.endpoint) || !isValidKey(body?.keys?.p256dh, 256) || !isValidKey(body?.keys?.auth, 64)) {
      return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 })
    }

    await db.insert(pushSubscriptions).values({
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
    }).onConflictDoNothing()

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to save subscription' }, { status: 500 })
  }
}
