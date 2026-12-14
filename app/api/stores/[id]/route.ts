import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'
import { updateStore } from '@/lib/store-update'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  return updateStore(id, await req.json().catch(() => ({})))
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const { isValid, response } = await validateStoreAccess(id)
  if (!isValid) return response

  const { rows } = await db.query('SELECT * FROM public.stores WHERE id = $1', [id])
  if (rows.length === 0) return NextResponse.json({ error: 'Store not found' }, { status: 404 })
  return NextResponse.json(rows[0])
}
