import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/api-guard'

/** Super admin: all stores with their owner (grouped client-side by user_id). */
export async function GET() {
  const { response: denied } = await requireSuperAdmin()
  if (denied) return denied

  const { rows } = await db.query(
    `SELECT s.id, s.name, s.subdomain, s.plan, s.status, s.user_id, s.created_at, u.email AS owner_email
       FROM public.stores s JOIN public.users u ON u.id = s.user_id
      ORDER BY s.created_at DESC`
  )
  return NextResponse.json(rows)
}
