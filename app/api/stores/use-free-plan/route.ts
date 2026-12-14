import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

/** Owner of a store waiting for payment switches back to the free plan. */
export async function POST(req: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { storeId } = await req.json().catch(() => ({}))
  const { rowCount } = await db.query(
    `UPDATE public.stores SET plan = 'trial', status = 'active', updated_at = now()
      WHERE id = $1 AND user_id = $2 AND status = 'pending_payment'`,
    [storeId, user.userId]
  )
  if (!rowCount) return NextResponse.json({ error: 'Store not found' }, { status: 404 })
  return NextResponse.json({ success: true })
}
