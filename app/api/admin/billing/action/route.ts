import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/api-guard'

export async function POST(req: NextRequest) {
  const { response: denied } = await requireSuperAdmin()
  if (denied) return denied

  try {
    const body = await req.json()
    const { action } = body

    if (action === 'confirm_payment') {
      const { id, status, payment_method, paid_at, notes, discount_amount, amount } = body.payload
      await db.query(
        'UPDATE public.store_billing SET status = $1, payment_method = $2, paid_at = $3, notes = $4, discount_amount = $5, amount = $6 WHERE id = $7',
        [status, payment_method, paid_at, notes, discount_amount, amount, id]
      )
      return NextResponse.json({ success: true })
    }

    if (action === 'grant_trial') {
      const { id, expires_at } = body.payload
      await db.query(
        'UPDATE public.stores SET trial_expires_at = $1 WHERE id = $2',
        [expires_at, id]
      )
      return NextResponse.json({ success: true })
    }

    if (action === 'save_scarcity') {
      const { key, value, description, id } = body.payload
      if (id) {
        const { rows } = await db.query(
          'UPDATE public.platform_settings SET value = $1, description = $2, updated_at = NOW() WHERE id = $3 RETURNING id',
          [value, description, id]
        )
        return NextResponse.json({ success: true, data: rows })
      } else {
        const { rows } = await db.query(
          'INSERT INTO public.platform_settings (key, value, description) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description RETURNING id',
          [key, value, description]
        )
        return NextResponse.json({ success: true, data: rows })
      }
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
