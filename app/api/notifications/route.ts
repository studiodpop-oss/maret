import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, storeIdOf } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  const { isValid, response } = await validateStoreAccess(storeId)
  if (!isValid) return response

  const { rows } = await db.query(
    'SELECT * FROM public.notifications WHERE store_id = $1 ORDER BY created_at DESC LIMIT 200',
    [storeId]
  )
  return NextResponse.json(rows)
}

export async function POST(req: NextRequest) {
  try {
    const { store_id, title, message, type, link } = await req.json()
    const { isValid, response } = await validateStoreAccess(store_id)
    if (!isValid) return response

    const { rows } = await db.query(
      `INSERT INTO public.notifications (store_id, title, message, type, link) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [store_id, String(title || '').slice(0, 200), message, type || 'info', link]
    )
    return NextResponse.json(rows[0])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, store_id, is_read } = await req.json()

    if (id) {
      const storeId = await storeIdOf('notifications', id)
      const { isValid, response } = await validateStoreAccess(storeId)
      if (!isValid) return response
      const { rows } = await db.query(
        'UPDATE public.notifications SET is_read = $1 WHERE id = $2 AND store_id = $3 RETURNING *',
        [is_read !== false, id, storeId]
      )
      return NextResponse.json(rows[0])
    }

    if (store_id) {
      const { isValid, response } = await validateStoreAccess(store_id)
      if (!isValid) return response
      const { rowCount } = await db.query(
        'UPDATE public.notifications SET is_read = true WHERE store_id = $1 AND is_read = false',
        [store_id]
      )
      return NextResponse.json({ count: rowCount })
    }

    return NextResponse.json({ error: 'ID or Store ID required' }, { status: 400 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  const storeId = await storeIdOf('notifications', id)
  if (!id || !storeId) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { isValid, response } = await validateStoreAccess(storeId)
  if (!isValid) return response

  await db.query('DELETE FROM public.notifications WHERE id = $1 AND store_id = $2', [id, storeId])
  return NextResponse.json({ success: true })
}
