import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, insertScoped } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  if (!storeId) return NextResponse.json({ error: 'Store ID required' }, { status: 400 })

  const { isValid, response } = await validateStoreAccess(storeId, 'products')
  if (!isValid) return response

  try {
    const { rows } = await db.query('SELECT * FROM public.categories WHERE store_id = $1 ORDER BY sort_order, name', [storeId])
    return NextResponse.json(rows)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { isValid, response } = await validateStoreAccess(body.store_id, 'products')
    if (!isValid) return response

    const row = await insertScoped('categories', body.store_id, body)
    return NextResponse.json(row)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
