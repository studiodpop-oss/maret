import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/api-guard'

export async function POST(req: NextRequest) {
  const { user, response: denied } = await requireSuperAdmin()
  if (denied || !user) return denied

  const body = await req.json()

  try {
    await db.query(`
      INSERT INTO public.admin_activity_log (admin_id, action, target_type, target_id, details)
      VALUES ($1, $2, $3, $4, $5)
    `, [user.userId, body.action, body.target_type || null, body.target_id || null, body.details ? JSON.stringify(body.details) : null])

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Log Activity API error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
