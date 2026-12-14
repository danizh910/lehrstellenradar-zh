import { NextRequest, NextResponse } from 'next/server'
import { getSettings, updateSettings, type AppSettings } from '@/lib/settings'

const KEYS = ['telegramEnabled', 'emailEnabled', 'pushEnabled'] as const

export async function GET() {
  const settings = await getSettings()
  return NextResponse.json(settings)
}

export async function POST(req: NextRequest) {
  // Only the app's own page may change settings: blocks cross-site requests from other websites.
  // ponytail: keine echte Anmeldung; wer die API direkt aufruft, kommt durch. Login nachrüsten, falls nötig.
  const origin = req.headers.get('origin')
  if (!origin || new URL(origin).host !== req.nextUrl.host) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Ungültige Anfrage' }, { status: 400 })
  }

  // Whitelist: only the three switches, only booleans; nothing else reaches the DB.
  const patch: Partial<AppSettings> = {}
  for (const key of KEYS) {
    const value = (body as Record<string, unknown>)[key]
    if (value === undefined) continue
    if (typeof value !== 'boolean') {
      return NextResponse.json({ error: `${key} muss true/false sein` }, { status: 400 })
    }
    patch[key] = value
  }

  try {
    const updated = await updateSettings(patch)
    return NextResponse.json(updated)
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Speichern fehlgeschlagen' }, { status: 500 })
  }
}
