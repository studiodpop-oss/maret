import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, storeIdOf } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get('order_id')
  const storeId = await storeIdOf('orders', orderId)
  if (!orderId || !storeId) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  const { isValid, response } = await validateStoreAccess(storeId, 'orders')
  if (!isValid) return response

  const { rows } = await db.query('SELECT * FROM public.order_items WHERE order_id = $1 ORDER BY created_at', [orderId])
  return NextResponse.json(rows)
}

/** Legacy: add items to an existing order. Prefer POST /api/orders with `items`. */
export async function POST(req: NextRequest) {
  try {
    const items = await req.json()
    if (!Array.isArray(items) || items.length === 0) return NextResponse.json({ error: 'Array expected' }, { status: 400 })

    const orderIds = Array.from(new Set(items.map((i: any) => i.order_id)))
    for (const orderId of orderIds) {
      const storeId = await storeIdOf('orders', orderId)
      const { isValid, response } = await validateStoreAccess(storeId, 'pos')
      if (!isValid) return response
    }

    for (const item of items) {
      await db.query(
        'INSERT INTO public.order_items (order_id, product_id, product_name, qty, price) VALUES ($1, $2, $3, $4, $5)',
        [item.order_id, item.product_id, item.product_name, item.qty, item.price]
      )
    }
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
