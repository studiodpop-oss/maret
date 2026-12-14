import { cache } from 'react'
import { db } from '@/lib/db'
import { getMonthlyOrderLimit } from '@/lib/store-limits'

// Never sent to the browser on public pages.
const PRIVATE_STORE_FIELDS = ['midtrans_server_key', 'admin_notes', 'user_id', 'email']

/** Loads a store by subdomain for public pages, without secrets. Returns null if missing/suspended. */
export const getPublicStore = cache(async (subdomain: string) => {
  let rows: any[] = []
  try {
    ;({ rows } = await db.query(`SELECT * FROM public.stores WHERE subdomain = $1 AND status <> 'suspended'`, [subdomain]))
  } catch {
    return null
  }
  const store = rows[0]
  if (!store) return null

  const limit = await getMonthlyOrderLimit(store)
  const safe: Record<string, any> = {
    ...store,
    midtrans_configured: !!(store.midtrans_enabled && store.midtrans_server_key),
    max_orders_per_month: limit,
  }
  for (const key of PRIVATE_STORE_FIELDS) delete safe[key]
  return safe
})
