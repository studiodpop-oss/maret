import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/api-guard'

/** Super admin approves/rejects a store's custom-domain request (DNS/TLS setup stays manual). */
export async function setDomainStatus(request: Request, storeId: string, status: 'approved' | 'rejected') {
  const { user, response: denied } = await requireSuperAdmin()
  if (denied || !user) return denied!

  await db.query('UPDATE public.stores SET custom_domain_status = $1, updated_at = now() WHERE id = $2', [status, storeId])
  await db.query(
    `INSERT INTO public.admin_activity_log (admin_id, action, target_type, target_id) VALUES ($1, $2, 'store', $3)`,
    [user.userId, `domain_${status}`, storeId]
  ).catch(console.error)

  return NextResponse.redirect(new URL('/admin/domains', request.url), 303)
}
