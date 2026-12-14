import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'

/** Sends a test message with the store's saved Telegram settings. */
export async function POST(request: NextRequest) {
  const { store_id } = await request.json().catch(() => ({}))
  const { isValid, response } = await validateStoreAccess(store_id, 'settings')
  if (!isValid) return response

  const { rows } = await db.query(
    `SELECT s.name, n.telegram_bot_token, n.telegram_chat_id FROM public.stores s
       LEFT JOIN public.notification_settings n ON n.store_id = s.id WHERE s.id = $1`,
    [store_id]
  )
  const row = rows[0]
  if (!row?.telegram_bot_token || !row?.telegram_chat_id) {
    return NextResponse.json({ error: 'Telegram not configured' }, { status: 400 })
  }

  const res = await fetch(`https://api.telegram.org/bot${row.telegram_bot_token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: row.telegram_chat_id,
      text: `Test notifikasi Maret untuk toko ${row.name}. Kalau pesan ini masuk, notifikasi Telegram sudah terhubung.`,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    return NextResponse.json({ error: err.description ?? 'Telegram error' }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}
