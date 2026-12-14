import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  const code = req.nextUrl.searchParams.get('code')
  
  if (!storeId || !code) return NextResponse.json({ error: 'Store ID and Code required' }, { status: 400 })

  try {
    const { rows } = await db.query(
      'SELECT * FROM public.discounts WHERE store_id = $1 AND code = $2 AND is_active = true LIMIT 1',
      [storeId, code.toUpperCase()]
    )
    
    if (rows.length === 0) return NextResponse.json({ error: 'Discount not found' }, { status: 404 })
    
    return NextResponse.json(rows[0])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
