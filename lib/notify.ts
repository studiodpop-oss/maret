import { db } from '@/lib/db'

/**
 * Sends a Telegram message for a store if it configured a bot token + chat id
 * (Settings → Notifikasi). Never throws: notifications must not break checkout.
 */
export async function sendStoreTelegram(storeId: string, text: string): Promise<boolean> {
  try {
    const { rows } = await db.query(
      `SELECT telegram_enabled, telegram_bot_token, telegram_chat_id
         FROM public.notification_settings WHERE store_id = $1`,
      [storeId]
    )
    const s = rows[0]
    if (!s?.telegram_enabled || !s.telegram_bot_token || !s.telegram_chat_id) return false
    const res = await fetch(`https://api.telegram.org/bot${s.telegram_bot_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: s.telegram_chat_id, text }),
    })
    return res.ok
  } catch (err) {
    console.error('[notify] telegram failed:', err)
    return false
  }
}

export function newOrderText(order: { id: string; customer_name?: string | null; total: number }, items: { name: string; qty: number }[]) {
  return [
    'Pesanan baru!',
    `ID: #${order.id.slice(0, 8).toUpperCase()}`,
    `Pelanggan: ${order.customer_name || '-'}`,
    `Total: Rp ${Number(order.total).toLocaleString('id-ID')}`,
    '',
    ...items.map(i => `- ${i.name} x${i.qty}`),
  ].join('\n')
}
