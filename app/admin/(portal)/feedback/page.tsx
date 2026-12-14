export const dynamic = 'force-dynamic'

import FeedbackClient from './FeedbackClient'
import { db } from '@/lib/db'

export default async function AdminFeedbackPage() {
  // Access is checked by app/admin/(portal)/layout.tsx (super admins only).
  const { rows } = await db.query(
    `SELECT f.*, json_build_object('name', s.name, 'subdomain', s.subdomain) AS stores
       FROM public.user_feedback f LEFT JOIN public.stores s ON s.id = f.store_id
      ORDER BY f.created_at DESC`
  )
  return <FeedbackClient feedback={rows} />
}
