import { db } from '@/lib/db'

/**
 * Effective monthly order limit for a store: per-store override first, then the plan's
 * `max_orders_per_month` feature. Returns null when unlimited.
 */
export async function getMonthlyOrderLimit(store: { max_orders_per_month?: number | null; plan?: string | null; trial_expires_at?: string | Date | null }): Promise<number | null> {
  if (store.max_orders_per_month) return store.max_orders_per_month
  const trialActive = store.trial_expires_at && new Date(store.trial_expires_at) > new Date()
  const plan = trialActive ? 'pro' : (store.plan || 'trial')
  const { rows } = await db.query(
    `SELECT enabled, limit_value FROM public.plan_features WHERE plan_name = $1 AND feature_key = 'max_orders_per_month'`,
    [plan]
  )
  const f = rows[0]
  if (!f || !f.enabled || f.limit_value == null) return null
  return f.limit_value
}

export async function getMonthlyOrderCount(storeId: string): Promise<number> {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS count FROM public.orders WHERE store_id = $1 AND created_at >= date_trunc('month', now())`,
    [storeId]
  )
  return rows[0].count
}
