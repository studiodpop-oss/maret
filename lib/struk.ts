import { APP_URL } from './constants'

// Helper untuk generate WA link manual (tombol di dashboard)
export function getWAStrukLink(
  order: {
    customer_phone?: string | null
    customer_name?: string | null
    order_token?: string | null
    order_number?: string | null
    total?: number | null
    total_amount?: number | null
    payment_method?: string | null
  },
  storeName: string
): string | null {
  if (!order.customer_phone || !order.order_token) return null

  const phone = order.customer_phone
    .replace(/\s+/g, '')
    .replace(/^0/, '62')
    .replace(/\D/g, '')

  // Deteksi environment untuk strukUrl
  // Di client side, kita bisa pakai window.location.origin
  // Di background, kita pakai default maret.in atau env
  const origin = typeof window !== 'undefined' ? window.location.origin : APP_URL
  const strukUrl = `${origin}/struk/${order.order_token}`
  
  const nama = (order.customer_name ?? 'Kak').split(' ')[0]
  const nomorOrder = order.order_number ? ` #${order.order_number}` : ''
  const total = order.total ?? order.total_amount ?? 0

  const pesan = [
    `Halo ${nama}! 👋`,
    `Terima kasih sudah berbelanja di *${storeName}*.`,
    ``,
    `📋 Struk digital kamu${nomorOrder}:`,
    `💰 Total: Rp ${Math.round(total).toLocaleString('id-ID')}`,
    `💳 Pembayaran: ${order.payment_method ?? 'Manual'}`,
    ``,
    `👉 Lihat & simpan struk:`,
    strukUrl,
    ``,
    `Ada pertanyaan? Balas pesan ini ya 😊`,
  ].join('\n')

  return `https://wa.me/${phone}?text=${encodeURIComponent(pesan)}`
}
