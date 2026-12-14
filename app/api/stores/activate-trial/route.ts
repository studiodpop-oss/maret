import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { storeId } = await req.json()
    if (!storeId) return NextResponse.json({ error: 'Missing storeId' }, { status: 400 })

    const { rows: stores } = await db.query('SELECT id FROM public.stores WHERE id = $1 AND user_id = $2', [storeId, user.userId])
    if (stores.length === 0) return NextResponse.json({ error: 'Store not found or unauthorized' }, { status: 404 })

    const trialExpiresAt = new Date()
    trialExpiresAt.setDate(trialExpiresAt.getDate() + 3)

    await db.query('UPDATE public.stores SET trial_expires_at = $1 WHERE id = $2', [trialExpiresAt.toISOString(), storeId])

    return NextResponse.json({ success: true, expiresAt: trialExpiresAt })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
