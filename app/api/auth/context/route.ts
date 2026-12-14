import { NextRequest, NextResponse } from 'next/server'
import { getStaffContext } from '@/lib/staff'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const subdomain = req.nextUrl.searchParams.get('subdomain') || undefined
  const { data: context, error } = await getStaffContext(subdomain)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!context) return NextResponse.json({ data: null })

  // Enrich with names
  const { rows: storeRows } = await db.query('SELECT name FROM public.stores WHERE id = $1', [context.storeId])
  let branchName = null
  if (context.branchId) {
    const { rows: branchRows } = await db.query('SELECT name FROM public.branches WHERE id = $1', [context.branchId])
    branchName = branchRows[0]?.name
  }

  return NextResponse.json({
    data: {
      ...context,
      storeName: storeRows[0]?.name,
      branchName
    }
  })
}
