import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { db } from '@/lib/db'
import { validateStoreAccess, pickColumns, updateScoped, storeIdOf } from '@/lib/api-guard'

// Columns the dashboard may never set directly on an order.
const PROTECTED = ['customer_id', 'midtrans_order_id', 'payment_token', 'payment_url', 'struk_wa_sent']

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  if (!storeId) return NextResponse.json({ error: 'Store ID required' }, { status: 400 })

  const { isValid, context, response } = await validateStoreAccess(storeId, 'orders')
  if (!isValid) return response

  const countOnly = req.nextUrl.searchParams.get('count') === 'true'
  const startOfMonth = req.nextUrl.searchParams.get('start_of_month')

  try {
    let query = 'SELECT * FROM public.orders WHERE store_id = $1'
    const params: any[] = [storeId]

    // Staff tied to a branch only see that branch.
    if (context && !context.isOwner && context.branchId) {
      params.push(context.branchId)
      query += ` AND branch_id = $${params.length}`
    }
    if (startOfMonth) {
      params.push(startOfMonth)
      query += ` AND created_at >= $${params.length}`
    }

    if (countOnly) {
      const { rows } = await db.query(`SELECT COUNT(*) FROM (${query}) as t`, params)
      return NextResponse.json({ count: parseInt(rows[0].count) })
    }

    const { rows } = await db.query(query + ' ORDER BY created_at DESC', params)
    return NextResponse.json(rows)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

/**
 * Creates an order (POS / kasir).
 * If `items` is sent, the order, its items and the stock decrement are written in ONE
 * transaction and item names/prices are taken from the database, not from the client.
 */
export async function POST(req: NextRequest) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const { store_id, items } = body
  if (!store_id) return NextResponse.json({ error: 'store_id is required' }, { status: 400 })

  const { isValid, context, response } = await validateStoreAccess(store_id, 'pos')
  if (!isValid || !context) return response

  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    const orderData: Record<string, any> = { ...body }
    delete orderData.items
    orderData.order_token = orderData.order_token || randomBytes(16).toString('hex')
    orderData.staff_id = context.userId
    if (!context.isOwner && context.branchId) orderData.branch_id = context.branchId

    let lines: { product_id: string; product_name: string; qty: number; price: number; is_digital: boolean; stock: number }[] = []
    if (Array.isArray(items) && items.length > 0) {
      const ids = items.map((i: any) => i.product_id)
      const { rows: products } = await client.query(
        'SELECT id, name, price, stock, is_digital FROM public.products WHERE store_id = $1 AND id = ANY($2::uuid[]) FOR UPDATE',
        [store_id, ids]
      )
      const byId = new Map(products.map((p: any) => [p.id, p]))
      for (const i of items) {
        const p: any = byId.get(i.product_id)
        const qty = Math.max(1, parseInt(i.qty) || 1)
        if (!p) throw Object.assign(new Error('Produk tidak ditemukan'), { status: 400 })
        if (!p.is_digital && p.stock < qty) throw Object.assign(new Error(`Stok ${p.name} tidak cukup (sisa ${p.stock})`), { status: 409 })
        lines.push({ product_id: p.id, product_name: p.name, qty, price: p.price, is_digital: p.is_digital, stock: p.stock })
      }
      const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
      const discount = Math.min(Math.max(0, parseInt(orderData.discount_amount ?? orderData.discount) || 0), subtotal)
      orderData.subtotal = subtotal
      orderData.discount = discount
      orderData.discount_amount = discount
      orderData.total = subtotal - discount
      orderData.total_amount = subtotal - discount
      if (orderData.status === 'completed' && !orderData.payment_status) {
        orderData.payment_status = 'paid'
        orderData.paid_at = new Date().toISOString()
      }
    }

    const { cols, values } = await pickColumns('orders', orderData, PROTECTED)
    const allCols = ['store_id', ...cols]
    const { rows } = await client.query(
      `INSERT INTO public.orders (${allCols.join(', ')}) VALUES (${allCols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
      [store_id, ...values]
    )
    const order = rows[0]

    for (const l of lines) {
      await client.query(
        'INSERT INTO public.order_items (order_id, product_id, product_name, qty, price) VALUES ($1, $2, $3, $4, $5)',
        [order.id, l.product_id, l.product_name, l.qty, l.price]
      )
      if (!l.is_digital) {
        await client.query('UPDATE public.products SET stock = stock - $1, updated_at = now() WHERE id = $2', [l.qty, l.product_id])
        await client.query(
          `INSERT INTO public.stock_movements (store_id, product_id, type, qty, qty_before, qty_after, reference, notes)
           VALUES ($1, $2, 'out', $3, $4, $5, $6, 'Penjualan kasir')`,
          [store_id, l.product_id, l.qty, l.stock, l.stock - l.qty, order.order_number || order.id]
        )
      }
    }

    if (lines.length > 0) {
      await client.query(
        `INSERT INTO public.notifications (store_id, title, message, type, link) VALUES ($1, $2, $3, 'success', '/orders')`,
        [store_id, 'Pembayaran Berhasil (POS)',
         `Transaksi #${order.id.slice(0, 8).toUpperCase()} sebesar Rp ${Number(order.total).toLocaleString('id-ID')} telah selesai.`]
      )
    }

    await client.query('COMMIT')
    return NextResponse.json({ ...order, order_items: lines.map(l => ({ ...l, order_id: order.id })) })
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {})
    return NextResponse.json({ error: error.message }, { status: error.status || 500 })
  } finally {
    client.release()
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, store_id: _ignored, ...updates } = body
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 })

    // The store is derived from the order itself, so the client does not need to send it.
    const storeId = await storeIdOf('orders', id)
    if (!storeId) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    const { isValid, response } = await validateStoreAccess(storeId, 'orders')
    if (!isValid) return response

    if (updates.payment_status === 'paid' && !updates.paid_at) updates.paid_at = new Date().toISOString()

    const row = await updateScoped('orders', id, storeId, updates, [...PROTECTED, 'order_token', 'source', 'staff_id'])
    if (row === undefined) return NextResponse.json({ error: 'No valid updates' }, { status: 400 })
    if (!row) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    return NextResponse.json(row)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
