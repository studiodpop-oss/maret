import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/api-guard'

export async function GET() {
  const { response: denied } = await requireSuperAdmin()
  if (denied) return denied

  try {
    const [billingsRes, storesRes, plansRes, featuresRes, settingsRes] = await Promise.all([
      db.query(`
        SELECT sb.*, 
               json_build_object(
                 'id', s.id, 
                 'name', s.name, 
                 'subdomain', s.subdomain, 
                 'plan', s.plan, 
                 'trial_expires_at', s.trial_expires_at
               ) as store
        FROM public.store_billing sb
        LEFT JOIN public.stores s ON s.id = sb.store_id
        ORDER BY sb.created_at DESC
      `),
      db.query('SELECT id, name, subdomain, plan, status, trial_expires_at FROM public.stores'),
      db.query('SELECT * FROM public.plans ORDER BY sort_order ASC'),
      db.query('SELECT * FROM public.plan_features ORDER BY plan_name ASC'),
      db.query('SELECT * FROM public.platform_settings WHERE key = $1 LIMIT 1', ['landing_scarcity'])
    ])

    return NextResponse.json({
      billings: billingsRes.rows,
      stores: storesRes.rows,
      plans: plansRes.rows,
      features: featuresRes.rows,
      setting: settingsRes.rows[0] || null
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
