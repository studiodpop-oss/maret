import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { APP_URL } from '@/lib/constants'

/**
 * Creates a Midtrans Snap transaction for an online-store order.
 * The client only sends the order token; amounts and the store's server key come from the DB.
 */
export async function POST(req: Request) {
  try {
    const { order_token } = await req.json()
    if (!order_token) return NextResponse.json({ error: 'order_token wajib' }, { status: 400 })

    const { rows } = await db.query(
      `SELECT o.*, s.subdomain, s.midtrans_enabled, s.midtrans_server_key, s.midtrans_mode
         FROM public.orders o JOIN public.stores s ON s.id = o.store_id
        WHERE o.order_token = $1`,
      [order_token]
    )
    const order = rows[0]
    if (!order) return NextResponse.json({ error: 'Order tidak ditemukan' }, { status: 404 })
    if (!order.midtrans_enabled || !order.midtrans_server_key) {
      return NextResponse.json({ error: 'Midtrans belum diaktifkan untuk toko ini' }, { status: 400 })
    }
    if (order.payment_status === 'paid') return NextResponse.json({ error: 'Order sudah dibayar' }, { status: 400 })
    if (order.payment_token && order.payment_url) {
      return NextResponse.json({ token: order.payment_token, redirect_url: order.payment_url })
    }

    const { rows: items } = await db.query('SELECT product_id, product_name, qty, price FROM public.order_items WHERE order_id = $1', [order.id])
    const midtransOrderId = `MARET-${order.subdomain}-${order.id}`
    const finishUrl = `${APP_URL}/store-preview/${order.subdomain}/order/${order.order_token}`

    // Midtrans requires sum(item_details) == gross_amount, so non-item costs become extra lines.
    const itemDetails = items.map((i: any) => ({ id: i.product_id || 'item', price: i.price, quantity: i.qty, name: String(i.product_name || '').slice(0, 50) }))
    if (order.shipping_cost) itemDetails.push({ id: 'shipping', price: order.shipping_cost, quantity: 1, name: 'Ongkir' })
    if (order.tax_amount) itemDetails.push({ id: 'tax', price: order.tax_amount, quantity: 1, name: 'Pajak' })
    if (order.discount_amount) itemDetails.push({ id: 'discount', price: -order.discount_amount, quantity: 1, name: 'Diskon' })

    const baseUrl = order.midtrans_mode === 'production'
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions'

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(order.midtrans_server_key + ':').toString('base64')}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: midtransOrderId, gross_amount: order.total },
        customer_details: {
          first_name: order.customer_name || 'Pembeli',
          phone: order.customer_phone || '',
          ...(order.customer_email ? { email: order.customer_email } : {}),
        },
        item_details: itemDetails,
        callbacks: { finish: finishUrl, error: finishUrl, pending: finishUrl },
      }),
    })
    const data = await response.json()
    if (!response.ok) {
      console.error('Midtrans error:', data)
      return NextResponse.json({ error: data.error_messages?.join(', ') || 'Midtrans error' }, { status: response.status })
    }

    await db.query(
      'UPDATE public.orders SET midtrans_order_id = $1, payment_token = $2, payment_url = $3, updated_at = now() WHERE id = $4',
      [midtransOrderId, data.token, data.redirect_url, order.id]
    )
    return NextResponse.json({ token: data.token, redirect_url: data.redirect_url })
  } catch (error: any) {
    console.error('Payment API error:', error)
    return NextResponse.json({ error: 'Gagal membuat transaksi' }, { status: 500 })
  }
}
