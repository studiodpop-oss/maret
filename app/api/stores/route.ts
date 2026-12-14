import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { subdomainError } from '@/lib/store-fields'
import { updateStore } from '@/lib/store-update'

export async function POST(req: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const subdomain = typeof body.subdomain === 'string' ? body.subdomain.trim().toLowerCase() : ''
    if (!name) return NextResponse.json({ error: 'Nama toko wajib diisi' }, { status: 400 })
    const subErr = subdomainError(subdomain)
    if (subErr) return NextResponse.json({ error: subErr }, { status: 400 })

    // One store per owner account (the dashboard works with a single active store).
    const { rows: existing } = await db.query('SELECT id FROM public.stores WHERE user_id = $1 LIMIT 1', [user.userId])
    if (existing.length > 0) return NextResponse.json({ error: 'Akun ini sudah punya toko' }, { status: 400 })

    // Only plans that exist & are active; free plan is active immediately, paid ones wait for payment.
    const { rows: planRows } = await db.query('SELECT name, price FROM public.plans WHERE name = $1 AND is_active = true', [body.plan || 'trial'])
    const plan = planRows[0] || { name: 'trial', price: 0 }
    const status = plan.price > 0 ? 'pending_payment' : 'active'

    const { rows } = await db.query(
      `INSERT INTO public.stores (user_id, name, subdomain, description, primary_color, plan, status)
       VALUES ($1, $2, $3, $4, COALESCE($5, '#2563EB'), $6, $7) RETURNING *`,
      [user.userId, name.slice(0, 80), subdomain, body.description || null, body.primary_color || null, plan.name, status]
    )
    const store = rows[0]

    // Sensible defaults so the online store can take orders right away.
    await db.query(
      `INSERT INTO public.payment_methods (store_id, type, label, sort_order) VALUES ($1, 'cash', 'Bayar di Tempat (Tunai)', 0)`,
      [store.id]
    )
    await db.query(
      `INSERT INTO public.shipping_methods (store_id, name, type, flat_rate, sort_order) VALUES ($1, 'Ambil di Toko', 'pickup', 0, 0)`,
      [store.id]
    )

    return NextResponse.json(store)
  } catch (error: any) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Subdomain sudah dipakai' }, { status: 400 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  if (!body.id) return NextResponse.json({ error: 'ID is required' }, { status: 400 })
  return updateStore(body.id, body)
}
