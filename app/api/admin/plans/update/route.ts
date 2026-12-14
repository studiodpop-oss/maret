import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const user = await getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Verify Superadmin Status
    const { rows: isAdmin } = await db.query(
      'SELECT id FROM public.super_admins WHERE user_id = $1',
      [user.userId]
    )
    if (isAdmin.length === 0) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { plan, features } = await req.json()

    if (!plan || !plan.id) {
      return NextResponse.json({ error: 'Data paket tidak lengkap' }, { status: 400 })
    }

    // 1. Update basic plan info
    await db.query(`
      UPDATE public.plans 
      SET display_name = $1, price = $2, discount_percent = $3, sort_order = $4, is_active = $5
      WHERE id = $6
    `, [plan.display_name, plan.price, plan.discount_percent || 0, plan.sort_order, plan.is_active, plan.id])

    // 2. Handle features - delete and insert
    if (features && Array.isArray(features)) {
      await db.query('DELETE FROM public.plan_features WHERE plan_name = $1', [plan.name])

      for (const f of features) {
        await db.query(`
          INSERT INTO public.plan_features (plan_name, feature_key, feature_label, enabled, limit_value)
          VALUES ($1, $2, $3, $4, $5)
        `, [plan.name, f.feature_key, f.feature_label, f.enabled, f.limit_value])
      }
    }

    return NextResponse.json({ success: true })

  } catch (error: any) {
    console.error('Plan Update API error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
