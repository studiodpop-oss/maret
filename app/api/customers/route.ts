import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  const phone = req.nextUrl.searchParams.get('phone')
  const { isValid, response } = await validateStoreAccess(storeId, 'pos')
  if (!isValid) return response

  const { rows } = await db.query(
    'SELECT name, address, email FROM public.customers WHERE store_id = $1 AND phone = $2 LIMIT 1',
    [storeId, phone]
  )
  return NextResponse.json(rows[0] || null)
}

export async function PUT(req: NextRequest) {
  try {
    const { store_id, phone, name } = await req.json()
    const { isValid, response } = await validateStoreAccess(store_id, 'pos')
    if (!isValid) return response
    if (!phone) return NextResponse.json({ error: 'phone required' }, { status: 400 })

    const { rows } = await db.query(
      `INSERT INTO public.customers (store_id, phone, name) VALUES ($1, $2, $3)
       ON CONFLICT (store_id, phone) DO UPDATE SET name = EXCLUDED.name RETURNING *`,
      [store_id, phone, name]
    )
    return NextResponse.json(rows[0])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
