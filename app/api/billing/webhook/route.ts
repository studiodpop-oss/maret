import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import crypto from 'crypto'

export async function POST(req: Request) {
  try {
    const payload = await req.json()
    const serverKey = process.env.MIDTRANS_SERVER_KEY!

    // 1. Verify Signature
    const { order_id, status_code, gross_amount, signature_key } = payload
    const stringToHash = order_id + status_code + gross_amount + serverKey
    const localSignature = crypto.createHash('sha512').update(stringToHash).digest('hex')

    if (localSignature !== signature_key) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    // 2. Handle Status
    const status = payload.transaction_status
    
    if (status === 'settlement' || status === 'capture') {
      // Find the billing record
      const { rows: billingRows } = await db.query(
        'SELECT * FROM public.store_billing WHERE notes ILIKE $1 LIMIT 1',
        [`%${order_id}%`]
      )
      
      const billing = billingRows[0]

      if (billing) {
        // Update billing to PAID
        await db.query(
          'UPDATE public.store_billing SET status = $1, payment_method = $2, paid_at = $3 WHERE id = $4',
          ['paid', payload.payment_type, new Date().toISOString(), billing.id]
        )

        // Parse plan name from notes or lookup
        const planMatch = billing.notes?.match(/paket (\w+)/i)
        if (planMatch) {
          const planName = planMatch[1].toLowerCase()
          // Update store plan
          await db.query('UPDATE public.stores SET plan = $1 WHERE id = $2', [planName, billing.store_id])
        }
      }
    }

    return NextResponse.json({ success: true })

  } catch (error: any) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
