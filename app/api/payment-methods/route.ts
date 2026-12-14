import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, insertScoped, updateScoped, deleteScoped, storeIdOf } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  const { isValid, response } = await validateStoreAccess(storeId, 'settings')
  if (!isValid) return response

  const { rows } = await db.query('SELECT * FROM public.payment_methods WHERE store_id = $1 ORDER BY sort_order ASC', [storeId])
  return NextResponse.json(rows)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { isValid, response } = await validateStoreAccess(body.store_id, 'settings')
    if (!isValid) return response
    return NextResponse.json(await insertScoped('payment_methods', body.store_id, body))
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, ...updates } = await req.json()
    const storeId = await storeIdOf('payment_methods', id)
    if (!storeId) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const { isValid, response } = await validateStoreAccess(storeId, 'settings')
    if (!isValid) return response

    const row = await updateScoped('payment_methods', id, storeId, updates)
    if (row === undefined) return NextResponse.json({ error: 'No valid updates' }, { status: 400 })
    return NextResponse.json(row)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  const storeId = await storeIdOf('payment_methods', id)
  if (!id || !storeId) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { isValid, response } = await validateStoreAccess(storeId, 'settings')
  if (!isValid) return response

  await deleteScoped('payment_methods', id, storeId)
  return NextResponse.json({ success: true })
}
