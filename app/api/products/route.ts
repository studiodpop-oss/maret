import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, insertScoped } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  if (!storeId) return NextResponse.json({ error: 'Store ID required' }, { status: 400 })

  const { isValid, response } = await validateStoreAccess(storeId, 'products')
  if (!isValid) return response

  try {
    const { rows } = await db.query('SELECT * FROM public.products WHERE store_id = $1 ORDER BY created_at DESC', [storeId])
    return NextResponse.json(rows)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { store_id } = body
    if (!store_id) return NextResponse.json({ error: 'store_id is required' }, { status: 400 })

    const { isValid, response } = await validateStoreAccess(store_id, 'products')
    if (!isValid) return response
    if (!body.name) return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })

    const row = await insertScoped('products', store_id, body)
    return NextResponse.json(row)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
