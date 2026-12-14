import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  if (!storeId) return NextResponse.json({ error: 'Store ID required' }, { status: 400 })
  const { isValid, response } = await validateStoreAccess(storeId, 'stock')
  if (!isValid) return response

  try {
    const { rows } = await db.query(`
      SELECT sm.*, p.name as product_name, p.unit as product_unit
      FROM public.stock_movements sm
      LEFT JOIN public.products p ON sm.product_id = p.id
      WHERE sm.store_id = $1
      ORDER BY sm.created_at DESC
      LIMIT 100
    `, [storeId])
    
    // Map product_name back to product object for frontend compatibility if needed
    const formatted = rows.map(r => ({
      ...r,
      product: { name: r.product_name, unit: r.product_unit }
    }))
    
    return NextResponse.json(formatted)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { store_id, product_id, type, qty, qty_before, qty_after, hpp_per_unit, notes, reference } = body
    const { isValid, response } = await validateStoreAccess(store_id, 'stock')
    if (!isValid) return response
    // product must belong to the same store
    const { rows: own } = await db.query('SELECT 1 FROM public.products WHERE id = $1 AND store_id = $2', [product_id, store_id])
    if (own.length === 0) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

    const { rows } = await db.query(`
      INSERT INTO public.stock_movements 
      (store_id, product_id, type, qty, qty_before, qty_after, hpp_per_unit, notes, reference)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [store_id, product_id, type, qty, qty_before, qty_after, hpp_per_unit, notes, reference])

    return NextResponse.json(rows[0])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
