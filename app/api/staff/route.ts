import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  const { isValid, response } = await validateStoreAccess(storeId, 'staff')
  if (!isValid) return response

  try {
    const { rows: staff } = await db.query(
      `SELECT s.*, b.name as branch_name 
       FROM public.store_staff s 
       LEFT JOIN public.branches b ON s.branch_id = b.id 
       WHERE s.store_id = $1 AND s.is_active = true`,
      [storeId]
    )
    
    // Map branch_name back to branches object structure if needed by frontend
    const mappedStaff = staff.map((s: any) => ({
      ...s,
      branches: s.branch_name ? { name: s.branch_name } : null
    }))

    return NextResponse.json(mappedStaff)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
