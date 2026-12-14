import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/api-guard'

const STATUSES = ['open', 'in_progress', 'resolved', 'closed']

/** Super admin: update a feedback ticket's status / reply. */
export async function PATCH(req: NextRequest) {
  const { response: denied } = await requireSuperAdmin()
  if (denied) return denied

  const { id, status, admin_reply } = await req.json().catch(() => ({}))
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const { rows } = await db.query(
    `UPDATE public.user_feedback
        SET status = COALESCE($1, status), admin_reply = COALESCE($2, admin_reply), updated_at = now()
      WHERE id = $3 RETURNING *`,
    [STATUSES.includes(status) ? status : null, admin_reply ?? null, id]
  )
  if (!rows[0]) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(rows[0])
}
