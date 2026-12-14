import { NextRequest, NextResponse } from 'next/server'
import { validateStoreAccess } from '@/lib/api-guard'
import { sendStoreTelegram } from '@/lib/notify'

/**
 * Sends a Telegram message to the caller's own store chat.
 * (New online orders notify Telegram server-side from /api/public/checkout.)
 */
export async function POST(req: NextRequest) {
  const { store_id, text } = await req.json().catch(() => ({}))
  const { isValid, response } = await validateStoreAccess(store_id, 'settings')
  if (!isValid) return response

  const sent = await sendStoreTelegram(store_id, String(text || 'Notifikasi Maret').slice(0, 3000))
  return NextResponse.json({ success: sent })
}
