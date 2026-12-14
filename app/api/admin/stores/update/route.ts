import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { pickColumns } from '@/lib/api-guard'

export async function POST(req: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // 1. Verify Superadmin Status
  const { rows: isAdmin } = await db.query(
    'SELECT id FROM public.super_admins WHERE user_id = $1',
    [user.userId]
  )
  if (isAdmin.length === 0) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  // 2. Extract Payload
  const { storeId, updates } = await req.json()
  if (!storeId || !updates) return NextResponse.json({ error: 'Missing payload' }, { status: 400 })

  try {
    // 3. Perform Update
    const { cols, values } = await pickColumns('stores', updates, ['user_id'])
    if (cols.length === 0) return NextResponse.json({ error: 'No valid updates' }, { status: 400 })
    const setClause = cols.map((key, i) => `${key} = $${i + 1}`).join(', ')
    values.push(storeId)

    const { rowCount } = await db.query(
      `UPDATE public.stores SET ${setClause} WHERE id = $${values.length}`,
      values
    )

    if (rowCount === 0) return NextResponse.json({ error: 'Store not found' }, { status: 404 })

    // 4. Log Activity
    await db.query(`
      INSERT INTO public.admin_activity_log (admin_id, action, target_type, target_id, details)
      VALUES ($1, 'admin_update_store', 'store', $2, $3)
    `, [user.userId, storeId, JSON.stringify(updates)]).catch(console.error)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Admin Store Update Error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
