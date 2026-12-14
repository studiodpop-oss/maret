import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  if (!storeId) return NextResponse.json({ error: 'Store ID required' }, { status: 400 })

  try {
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
    
    const [banners, paymentMethods, shippingMethods, orderCountRes] = await Promise.all([
      db.query('SELECT * FROM public.store_banners WHERE store_id = $1 AND is_active = true ORDER BY sort_order', [storeId]),
      db.query('SELECT * FROM public.payment_methods WHERE store_id = $1 AND is_active = true ORDER BY sort_order', [storeId]),
      db.query('SELECT * FROM public.shipping_methods WHERE store_id = $1 AND is_active = true ORDER BY sort_order', [storeId]),
      db.query('SELECT COUNT(*) as count FROM public.orders WHERE store_id = $1 AND created_at >= $2', [storeId, startOfMonth])
    ])

    return NextResponse.json({
      banners: banners.rows,
      paymentMethods: paymentMethods.rows,
      shippingMethods: shippingMethods.rows,
      orderCount: parseInt(orderCountRes.rows[0].count) || 0
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
