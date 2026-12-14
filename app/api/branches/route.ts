import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, insertScoped, updateScoped, storeIdOf } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  // Public lookup by branch id (dine-in QR on the online store): only non-sensitive fields.
  const branchId = req.nextUrl.searchParams.get('id')
  if (branchId) {
    try {
      const { rows } = await db.query('SELECT id, name FROM public.branches WHERE id = $1 AND is_active = true', [branchId])
      return NextResponse.json(rows[0] || null)
    } catch {
      return NextResponse.json(null)
    }
  }

  const storeId = req.nextUrl.searchParams.get('store_id')
  const { isValid, response } = await validateStoreAccess(storeId)
  if (!isValid) return response

  try {
    const { rows: branches } = await db.query(
      `SELECT b.*,
        (SELECT COUNT(*) FROM public.store_staff s WHERE s.branch_id = b.id AND s.is_active = true) as staff_count,
        (SELECT json_agg(bill) FROM (SELECT status, period_end FROM public.branch_billing bb WHERE bb.branch_id = b.id ORDER BY created_at DESC LIMIT 1) bill) as branch_billing
       FROM public.branches b
       WHERE b.store_id = $1 AND b.is_active = true
       ORDER BY b.is_main DESC, b.created_at`,
      [storeId]
    )
    return NextResponse.json(branches.map((b: any) => ({
      ...b,
      store_staff: [{ count: parseInt(b.staff_count) }],
      branch_billing: b.branch_billing || [],
    })))
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { isValid, response } = await validateStoreAccess(body.store_id, 'branch')
    if (!isValid) return response
    return NextResponse.json(await insertScoped('branches', body.store_id, body))
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, ...updates } = await req.json()
    const storeId = await storeIdOf('branches', id)
    if (!storeId) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const { isValid, response } = await validateStoreAccess(storeId, 'branch')
    if (!isValid) return response

    const row = await updateScoped('branches', id, storeId, updates)
    if (row === undefined) return NextResponse.json({ error: 'No valid updates' }, { status: 400 })
    return NextResponse.json(row)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
