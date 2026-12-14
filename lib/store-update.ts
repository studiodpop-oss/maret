import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess, pickColumns, tableColumns } from '@/lib/api-guard'
import { STORE_ADMIN_ONLY_COLUMNS, subdomainError } from '@/lib/store-fields'

/** Shared by PATCH /api/stores (id in body) and PATCH /api/stores/[id]. */
export async function updateStore(id: string, body: Record<string, any>) {
  const { isValid, response } = await validateStoreAccess(id, 'settings')
  if (!isValid) return response!

  try {
    const updates = { ...body }
    delete updates.id
    if ('subdomain' in updates) {
      updates.subdomain = String(updates.subdomain || '').trim().toLowerCase()
      const subErr = subdomainError(updates.subdomain)
      if (subErr) return NextResponse.json({ error: subErr }, { status: 400 })
    }

    const { cols, values } = await pickColumns('stores', updates, STORE_ADMIN_ONLY_COLUMNS)
    if (cols.length === 0) return NextResponse.json({ error: 'No valid updates' }, { status: 400 })
    const columns = await tableColumns('stores')
    const setParts = cols.map((c, i) => `${c} = $${i + 1}`)
    if (columns.has('updated_at')) setParts.push('updated_at = now()')

    const { rows } = await db.query(
      `UPDATE public.stores SET ${setParts.join(', ')} WHERE id = $${cols.length + 1} RETURNING *`,
      [...values, id]
    )
    if (rows.length === 0) return NextResponse.json({ error: 'Store not found' }, { status: 404 })
    return NextResponse.json(rows[0])
  } catch (error: any) {
    if (error.code === '23505') return NextResponse.json({ error: 'Subdomain sudah dipakai' }, { status: 400 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

