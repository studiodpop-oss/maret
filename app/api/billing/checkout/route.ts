import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const user = await getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { plan_id, store_id } = await req.json()

    if (!plan_id || !store_id) {
      return NextResponse.json({ error: 'Missing plan_id or store_id' }, { status: 400 })
    }

    // 1. Fetch Plan Details
    const { rows: plans } = await db.query('SELECT * FROM public.plans WHERE id = $1', [plan_id])
    const plan = plans[0]

    if (!plan) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    }

    // 2. Fetch Store Details
    const { rows: stores } = await db.query('SELECT name, subdomain FROM public.stores WHERE id = $1 AND user_id = $2', [store_id, user.userId])
    const store = stores[0]

    if (!store) {
      return NextResponse.json({ error: 'Store not found or unauthorized' }, { status: 404 })
    }

    const orderId = `BILL-${Date.now()}-${store_id.slice(0, 8)}`
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true'
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    
    // 3. Create Midtrans Transaction
    const baseUrl = isProd
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions'

    const authHeader = `Basic ${Buffer.from(serverKey + ':').toString('base64')}`

    const payload = {
      transaction_details: {
        order_id: orderId,
        gross_amount: plan.price
      },
      customer_details: {
        first_name: store.name,
        email: user.email
      },
      item_details: [
        {
          id: plan.id,
          price: plan.price,
          quantity: 1,
          name: `Langganan Paket ${plan.display_name}`
        }
      ],
      callbacks: {
        finish: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?status=success`,
        error: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?status=error`,
        pending: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?status=pending`
      }
    }

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(payload),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json({ error: data.error_messages?.join(', ') || 'Midtrans Error' }, { status: 400 })
    }

    // 4. Create pending billing record
    await db.query(`
      INSERT INTO public.store_billing (store_id, amount, period, status, notes)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      store_id,
      plan.price,
      new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      'pending',
      `Upgrade ke paket ${plan.display_name} (Order ID: ${orderId})`
    ])

    return NextResponse.json({
      token: data.token,
      redirect_url: data.redirect_url
    })

  } catch (error: any) {
    console.error('Checkout API error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
