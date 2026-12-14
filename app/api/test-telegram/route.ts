import { NextRequest, NextResponse } from 'next/server'
import { requireOwnStore } from '@/lib/api-guard'

/** Tests a Telegram bot token + chat id before saving them (logged-in store staff only). */
export async function POST(req: NextRequest) {
  const { isValid, response } = await requireOwnStore('settings')
  if (!isValid) return response

  try {
    const { bot_token, chat_id } = await req.json()
    if (!/^\d+:[A-Za-z0-9_-]+$/.test(String(bot_token || ''))) {
      return NextResponse.json({ success: false, error: 'Format bot token tidak valid' }, { status: 400 })
    }
    const res = await fetch(`https://api.telegram.org/bot${bot_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id, text: 'Maret POS: bot kamu sudah terhubung. Selamat berjualan!' }),
    })
    const data = await res.json()
    if (data.ok) return NextResponse.json({ success: true })
    return NextResponse.json({ success: false, error: data.description }, { status: 400 })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
