import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { db } from '@/lib/db'
import { getMonthlyOrderCount, getMonthlyOrderLimit } from '@/lib/store-limits'
import { sendStoreTelegram, newOrderText } from '@/lib/notify'
import { sendOrderEmail, isEmailConfigured } from '@/lib/email'

const str = (v: any, max = 500) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)

/**
 * Public online-store checkout. Everything that affects money is recomputed here from the
 * database (product prices, discount, flat shipping, tax); the client only sends ids,
 * quantities and customer details.
 */
export async function POST(req: NextRequest) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const input = body.order || {}
  const items: any[] = Array.isArray(body.items) ? body.items : []
  const customer = body.customer || {}
  const storeId = input.store_id

  if (!storeId || items.length === 0) return NextResponse.json({ error: 'Keranjang kosong' }, { status: 400 })
  if (!str(customer.name || input.customer_name) || !str(customer.phone || input.customer_phone)) {
    return NextResponse.json({ error: 'Nama dan nomor HP wajib diisi' }, { status: 400 })
  }

  let storeRow: any
  try {
    const { rows } = await db.query('SELECT * FROM public.stores WHERE id = $1', [storeId])
    storeRow = rows[0]
  } catch {
    storeRow = null
  }
  if (!storeRow || storeRow.status === 'suspended') return NextResponse.json({ error: 'Toko tidak ditemukan' }, { status: 404 })
  if (storeRow.is_open === false) return NextResponse.json({ error: 'Toko sedang tutup' }, { status: 400 })

  const limit = await getMonthlyOrderLimit(storeRow)
  if (limit !== null && (await getMonthlyOrderCount(storeId)) >= limit) {
    return NextResponse.json({ error: 'Toko ini sedang mencapai batas pesanan bulanan.' }, { status: 403 })
  }

  // Dine-in QR links carry a branch id; it must belong to this store.
  let branchId: string | null = null
  if (input.branch_id) {
    try {
      const { rows } = await db.query('SELECT id FROM public.branches WHERE id = $1 AND store_id = $2', [input.branch_id, storeId])
      branchId = rows[0]?.id ?? null
    } catch {
      branchId = null
    }
  }

  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    // 1. Items: prices from DB, only active + online products of this store.
    const ids = items.map(i => i.product_id || i.id)
    const { rows: products } = await client.query(
      `SELECT id, name, price, image_url FROM public.products
        WHERE store_id = $1 AND id = ANY($2::uuid[]) AND is_active = true AND online_enabled = true`,
      [storeId, ids]
    )
    const byId = new Map(products.map((p: any) => [p.id, p]))
    const lines = items.map(i => {
      const p: any = byId.get(i.product_id || i.id)
      if (!p) throw Object.assign(new Error('Ada produk yang sudah tidak tersedia'), { status: 400 })
      const qty = Math.min(999, Math.max(1, parseInt(i.qty) || 1))
      return { product_id: p.id, product_name: p.name, qty, price: p.price, image_url: p.image_url }
    })
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)

    // 2. Discount (re-validated).
    let discountAmount = 0
    let discountId: string | null = null
    const wantedDiscount = body.discount_id || input.discount_id
    if (wantedDiscount) {
      const { rows } = await client.query(
        `SELECT * FROM public.discounts WHERE id = $1 AND store_id = $2 AND is_active = true
           AND (expires_at IS NULL OR expires_at > now()) AND (max_uses IS NULL OR uses_count < max_uses)
           AND min_purchase <= $3 FOR UPDATE`,
        [wantedDiscount, storeId, subtotal]
      )
      const d = rows[0]
      if (d) {
        discountAmount = d.type === 'percent' ? Math.floor(subtotal * d.value / 100) : d.value
        discountAmount = Math.min(discountAmount, subtotal)
        discountId = d.id
        await client.query('UPDATE public.discounts SET uses_count = uses_count + 1 WHERE id = $1', [d.id])
      }
    }

    // 3. Shipping: flat-rate methods come from DB; courier quotes (RajaOngkir) can't be re-checked here.
    const isDineIn = !!input.is_dine_in
    let shippingCost = 0
    let shippingMethodId: string | null = null
    if (!isDineIn) {
      if (input.shipping_method_id) {
        const { rows } = await client.query(
          'SELECT id, type, flat_rate FROM public.shipping_methods WHERE id = $1 AND store_id = $2 AND is_active = true',
          [input.shipping_method_id, storeId]
        )
        if (rows[0]) {
          shippingMethodId = rows[0].id
          shippingCost = ['free', 'pickup', 'custom'].includes(rows[0].type) ? 0 : rows[0].flat_rate
        }
      } else if (input.shipping_service) {
        shippingCost = Math.max(0, parseInt(input.shipping_cost) || 0)
      }
    }

    // 4. Tax.
    const afterDiscount = subtotal - discountAmount
    const taxAmount = storeRow.tax_enabled ? Math.floor(afterDiscount * (storeRow.tax_percent || 11) / 100) : 0
    const total = afterDiscount + shippingCost + taxAmount

    // 5. Customer upsert (by phone).
    const custName = str(customer.name || input.customer_name, 120)
    const custPhone = str(customer.phone || input.customer_phone, 30)
    const custEmail = str(customer.email || input.customer_email, 200)
    const custAddress = str(customer.address || input.customer_address, 1000)
    const { rows: custRows } = await client.query(
      `INSERT INTO public.customers (store_id, name, phone, email, address, total_orders, total_spent)
       VALUES ($1, $2, $3, $4, $5, 1, $6)
       ON CONFLICT (store_id, phone) DO UPDATE SET
         name = EXCLUDED.name, email = COALESCE(EXCLUDED.email, customers.email),
         address = COALESCE(EXCLUDED.address, customers.address),
         total_orders = customers.total_orders + 1, total_spent = customers.total_spent + EXCLUDED.total_spent
       RETURNING id`,
      [storeId, custName, custPhone, custEmail, custAddress, total]
    )

    // 6. Order.
    const datePart = new Date().toLocaleDateString('sv-SE', { timeZone: process.env.TZ || 'Asia/Jakarta' }).replace(/-/g, '')
    const orderNumber = `WEB/${datePart}/${randomBytes(2).toString('hex').toUpperCase()}`
    const orderToken = randomBytes(16).toString('hex')
    const paymentDetail = input.payment_detail && typeof input.payment_detail === 'object' ? JSON.stringify(input.payment_detail) : null

    const { rows: orderRows } = await client.query(
      `INSERT INTO public.orders (
         store_id, branch_id, customer_id, order_number, order_token, source, status, payment_status,
         order_mode, subtotal, tax_amount, shipping_cost, discount, discount_amount, total, total_amount, discount_id,
         customer_name, customer_phone, customer_email, customer_address, notes,
         payment_method, payment_detail, shipping_method_id, shipping_courier, shipping_service,
         is_dine_in, table_number
       ) VALUES ($1,$2,$3,$4,$5,'ONLINE','pending','unpaid',$6,$7,$8,$9,$10,$10,$11,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
       RETURNING *`,
      [
        storeId,
        branchId,
        custRows[0].id, orderNumber, orderToken,
        isDineIn ? 'dine_in' : 'delivery',
        subtotal, taxAmount, shippingCost, discountAmount, total, discountId,
        custName, custPhone, custEmail, str(input.customer_address, 1000) || custAddress, str(input.notes, 1000),
        str(input.payment_method, 100) || 'cash', paymentDetail, shippingMethodId,
        str(input.shipping_courier, 100), str(input.shipping_service, 100),
        isDineIn, isDineIn ? str(input.table_number, 20) : null,
      ]
    )
    const order = orderRows[0]

    for (const l of lines) {
      await client.query(
        'INSERT INTO public.order_items (order_id, product_id, product_name, qty, price, image_url) VALUES ($1, $2, $3, $4, $5, $6)',
        [order.id, l.product_id, l.product_name, l.qty, l.price, l.image_url]
      )
    }

    await client.query(
      `INSERT INTO public.notifications (store_id, title, message, type, link) VALUES ($1, $2, $3, 'new_order', '/orders')`,
      [storeId, 'Pesanan Online Baru!', `Ada pesanan dari ${custName || 'Pelanggan'} senilai Rp ${total.toLocaleString('id-ID')}.`]
    )

    await client.query('COMMIT')

    // Side effects after commit; failures are logged, never returned to the buyer.
    void sendStoreTelegram(storeId, newOrderText(order, lines.map(l => ({ name: l.product_name, qty: l.qty }))))
    if (custEmail && isEmailConfigured()) {
      sendOrderEmail({
        to: custEmail,
        customerName: custName || 'Pelanggan',
        orderId: order.id,
        orderToken,
        items: lines.map(l => ({ name: l.product_name, qty: l.qty, price: l.price })),
        total,
        storeName: storeRow.name,
        storeSubdomain: storeRow.subdomain,
      }).catch(err => console.error('[checkout] email failed:', err))
    }

    return NextResponse.json(order)
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {})
    console.error('[checkout] error:', error)
    return NextResponse.json({ error: error.status ? error.message : 'Gagal membuat pesanan' }, { status: error.status || 500 })
  } finally {
    client.release()
  }
}
