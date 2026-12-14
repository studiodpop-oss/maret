import { NextResponse } from 'next/server'
import { createHash, timingSafeEqual } from 'crypto'
import { db } from '@/lib/db'

/**
 * Midtrans HTTP notification for ONLINE-STORE orders (set this URL as "Payment Notification URL"
 * in the store's Midtrans dashboard: https://<your-domain>/api/payment/midtrans-webhook).
 * Port of the old Supabase edge function. Platform subscription payments use /api/billing/webhook.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { order_id: midtransOrderId, transaction_status, fraud_status, status_code, gross_amount, signature_key } = body

    const { rows } = await db.query(
      `SELECT o.id, o.status, o.store_id, o.payment_status, s.midtrans_server_key
         FROM public.orders o JOIN public.stores s ON s.id = o.store_id
        WHERE o.midtrans_order_id = $1`,
      [midtransOrderId]
    )
    const order = rows[0]
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    if (!order.midtrans_server_key) return NextResponse.json({ error: 'Server key missing' }, { status: 400 })

    const expected = createHash('sha512').update(`${midtransOrderId}${status_code}${gross_amount}${order.midtrans_server_key}`).digest('hex')
    const given = String(signature_key || '')
    if (given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
    }

    let paymentStatus = order.payment_status
    let orderStatus = order.status
    if (['capture', 'settlement'].includes(transaction_status) && fraud_status !== 'challenge') {
      paymentStatus = 'paid'
      orderStatus = order.status === 'pending' ? 'confirmed' : order.status
    } else if (['deny', 'expire', 'cancel'].includes(transaction_status)) {
      paymentStatus = 'expired'
      orderStatus = 'cancelled'
    }

    const becamePaid = paymentStatus === 'paid' && order.payment_status !== 'paid'
    const client = await db.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `UPDATE public.orders SET payment_status = $1, status = $2,
           paid_at = CASE WHEN $1 = 'paid' THEN COALESCE(paid_at, now()) ELSE paid_at END, updated_at = now()
         WHERE id = $3`,
        [paymentStatus, orderStatus, order.id]
      )
      if (becamePaid) {
        const { rows: items } = await client.query(
          `SELECT oi.product_id, oi.qty, p.stock, p.is_digital FROM public.order_items oi
             JOIN public.products p ON p.id = oi.product_id WHERE oi.order_id = $1 FOR UPDATE OF p`,
          [order.id]
        )
        for (const it of items) {
          if (it.is_digital) continue
          const after = Math.max(0, it.stock - it.qty)
          await client.query('UPDATE public.products SET stock = $1, updated_at = now() WHERE id = $2', [after, it.product_id])
          await client.query(
            `INSERT INTO public.stock_movements (store_id, product_id, type, qty, qty_before, qty_after, reference, notes)
             VALUES ($1, $2, 'out', $3, $4, $5, $6, 'Otomatis dikurangi via pembayaran Midtrans')`,
            [order.store_id, it.product_id, it.qty, it.stock, after, `Midtrans ${midtransOrderId}`]
          )
        }
      }
      await client.query('COMMIT')
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {})
      throw e
    } finally {
      client.release()
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Midtrans webhook error:', error)
    return NextResponse.json({ error: 'Webhook error' }, { status: 500 })
  }
}
