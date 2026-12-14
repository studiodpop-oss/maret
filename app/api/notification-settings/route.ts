import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, pickColumns } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  const { isValid, response } = await validateStoreAccess(storeId)
  if (!isValid) return response

  const { rows } = await db.query('SELECT * FROM public.notification_settings WHERE store_id = $1', [storeId])
  return NextResponse.json(rows[0] || null)
}

export async function PATCH(req: NextRequest) {
  try {
    const { store_id, ...updates } = await req.json()
    const { isValid, response } = await validateStoreAccess(store_id, 'settings')
    if (!isValid) return response

    const { cols, values } = await pickColumns('notification_settings', updates)
    if (cols.length === 0) return NextResponse.json({ error: 'No updates' }, { status: 400 })

    // $1 = store_id, $2.. = values
    const { rows } = await db.query(
      `INSERT INTO public.notification_settings (store_id, ${cols.join(', ')})
       VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join(', ')})
       ON CONFLICT (store_id) DO UPDATE SET ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')}, updated_at = now()
       RETURNING *`,
      [store_id, ...values]
    )
    return NextResponse.json(rows[0])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
