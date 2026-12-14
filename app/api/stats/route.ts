import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'

export async function GET(req: NextRequest) {

  const storeId = req.nextUrl.searchParams.get('store_id')
  if (!storeId) return NextResponse.json({ error: 'Missing store_id' }, { status: 400 })

  // 🛡️ SECURITY GUARD: Check access
  const { isValid, response } = await validateStoreAccess(storeId)
  if (!isValid) return response

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  try {
    const [pending, unread, monthly, products] = await Promise.all([
      db.query('SELECT COUNT(*) FROM public.orders WHERE store_id = $1 AND status = $2', [storeId, 'pending']),
      db.query('SELECT COUNT(*) FROM public.notifications WHERE store_id = $1 AND is_read = false', [storeId]),
      db.query('SELECT COUNT(*) FROM public.orders WHERE store_id = $1 AND created_at >= $2', [storeId, startOfMonth.toISOString()]),
      db.query('SELECT COUNT(*) FROM public.products WHERE store_id = $1 AND is_active = true', [storeId]),
    ])

    return NextResponse.json({
      pendingOrders: parseInt(pending.rows[0].count),
      unreadNotifications: parseInt(unread.rows[0].count),
      totalOrdersMonth: parseInt(monthly.rows[0].count),
      productCount: parseInt(products.rows[0].count),
    })
  } catch (error: any) {
    console.error('Stats API error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
