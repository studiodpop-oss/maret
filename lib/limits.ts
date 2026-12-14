import { db } from './db'

/**
 * Gets the number of orders created in the current calendar month for a store.
 */
export async function getCurrentMonthOrderCount(storeId: string): Promise<number> {
  const now = new Date()
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

  try {
    const { rows } = await db.query(
      'SELECT COUNT(*) as count FROM public.orders WHERE store_id = $1 AND created_at >= $2',
      [storeId, firstDayOfMonth]
    )
    return parseInt(rows[0].count, 10) || 0
  } catch (error) {
    console.error('Error fetching order count:', error)
    return 0
  }
}

/**
 * Checks if a store has reached its monthly order limit.
 */
export async function isOrderLimitReached(storeId: string, maxOrders: number): Promise<boolean> {
  if (maxOrders === 0) return false // No limit
  if (maxOrders >= 999999) return false // Unlimited
  
  const currentCount = await getCurrentMonthOrderCount(storeId)
  return currentCount >= maxOrders
}
