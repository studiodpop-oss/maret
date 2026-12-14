import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'

const CATEGORIES = ['feedback', 'feature_request', 'bug_report', 'other']

/** Store-side support/feedback tickets (Settings → Bantuan). Super admins answer them in /admin/feedback. */
export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get('store_id')
  const { isValid, response } = await validateStoreAccess(storeId)
  if (!isValid) return response

  const { rows } = await db.query(
    'SELECT * FROM public.user_feedback WHERE store_id = $1 ORDER BY created_at DESC LIMIT 100',
    [storeId]
  )
  return NextResponse.json(rows)
}

export async function POST(req: NextRequest) {
  const { store_id, category, subject, message } = await req.json().catch(() => ({}))
  const { isValid, context, response } = await validateStoreAccess(store_id)
  if (!isValid || !context) return response
  if (!subject || !message) return NextResponse.json({ error: 'Subjek dan pesan wajib diisi' }, { status: 400 })

  const { rows } = await db.query(
    `INSERT INTO public.user_feedback (store_id, user_id, category, subject, message)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [store_id, context.userId, CATEGORIES.includes(category) ? category : 'other', String(subject).slice(0, 200), String(message).slice(0, 5000)]
  )
  return NextResponse.json(rows[0])
}
