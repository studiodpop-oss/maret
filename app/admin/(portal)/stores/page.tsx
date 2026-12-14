import { db } from '@/lib/db'
import StoresClient from './StoresClient'

export default async function AdminStoresPage() {
  // Fetch stores with emails
  const { rows: stores } = await db.query(`
    SELECT 
      s.id, s.name, s.subdomain, s.plan, s.status,
      s.phone, s.address, s.whatsapp_number, s.city, s.province,
      s.midtrans_enabled, s.rajaongkir_enabled,
      s.is_dine_in_enabled, s.trial_ends_at,
      s.created_at,
      s.user_id,
      u.email
    FROM public.stores s
    LEFT JOIN public.users u ON s.user_id = u.id
    ORDER BY s.created_at DESC
  `)

  // Hitung order per toko bulan ini
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const { rows: orderCounts } = await db.query(`
    SELECT store_id, COUNT(*) as count
    FROM public.orders
    WHERE created_at >= $1
    GROUP BY store_id
  `, [startOfMonth.toISOString()])

  const countMap: Record<string, number> = {}
  orderCounts.forEach((o: any) => {
    countMap[o.store_id] = parseInt(o.count)
  })

  const storesWithCount = stores.map((s: any) => ({
    ...s,
    orders_this_month: countMap[s.id] ?? 0,
    email: s.email || '-',
  }))

  return <StoresClient stores={storesWithCount} />
}
