import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, storeIdOf } from '@/lib/api-guard'

export async function GET(req: NextRequest) {
  const branchId = req.nextUrl.searchParams.get('branch_id')
  const storeId = await storeIdOf('branches', branchId)
  const { isValid, response } = await validateStoreAccess(storeId)
  if (!isValid) return response

  const { rows } = await db.query('SELECT * FROM public.branch_tables WHERE branch_id = $1 ORDER BY created_at ASC', [branchId])
  return NextResponse.json(rows)
}

export async function POST(req: NextRequest) {
  try {
    const { branch_id, table_name, table_names } = await req.json()
    const storeId = await storeIdOf('branches', branch_id)
    const { isValid, response } = await validateStoreAccess(storeId, 'settings')
    if (!isValid) return response

    const names: string[] = Array.isArray(table_names) ? table_names : table_name ? [table_name] : []
    if (names.length === 0) return NextResponse.json({ error: 'No table names provided' }, { status: 400 })

    const results = []
    for (const raw of names) {
      const name = String(raw || '').trim().slice(0, 40)
      if (!name) continue
      const { rows } = await db.query(
        `INSERT INTO public.branch_tables (store_id, branch_id, table_name, is_active) VALUES ($1, $2, $3, true)
         ON CONFLICT (branch_id, table_name) DO NOTHING RETURNING *`,
        [storeId, branch_id, name]
      )
      if (rows[0]) results.push(rows[0])
    }
    return NextResponse.json(results.length === 1 ? results[0] : results)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  const storeId = await storeIdOf('branch_tables', id)
  if (!id || !storeId) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { isValid, response } = await validateStoreAccess(storeId, 'settings')
  if (!isValid) return response

  await db.query('DELETE FROM public.branch_tables WHERE id = $1 AND store_id = $2', [id, storeId])
  return NextResponse.json({ success: true })
}
