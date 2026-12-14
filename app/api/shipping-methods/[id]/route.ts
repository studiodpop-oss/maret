import { NextRequest, NextResponse } from 'next/server'
import { validateStoreAccess, updateScoped, deleteScoped, storeIdOf } from '@/lib/api-guard'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const storeId = await storeIdOf('shipping_methods', id)
  if (!storeId) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { isValid, response } = await validateStoreAccess(storeId, 'settings')
  if (!isValid) return response

  try {
    const row = await updateScoped('shipping_methods', id, storeId, await req.json())
    if (row === undefined) return NextResponse.json({ error: 'No valid updates' }, { status: 400 })
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(row)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const storeId = await storeIdOf('shipping_methods', id)
  if (!storeId) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { isValid, response } = await validateStoreAccess(storeId, 'settings')
  if (!isValid) return response

  try {
    await deleteScoped('shipping_methods', id, storeId)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
