import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/api-guard'

/** Super admin: one store with owner email, basic stats, recent orders, customers and admin log. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response: denied } = await requireSuperAdmin()
  if (denied) return denied
  const { id } = await params

  try {
    const { rows } = await db.query(
      `SELECT s.*, u.email AS owner_email,
         (SELECT COUNT(*)::int FROM public.orders o WHERE o.store_id = s.id) AS total_orders,
         (SELECT COALESCE(SUM(total), 0)::int FROM public.orders o WHERE o.store_id = s.id AND o.status = 'completed') AS total_revenue,
         (SELECT COUNT(*)::int FROM public.orders o WHERE o.store_id = s.id AND o.created_at >= date_trunc('month', now())) AS orders_this_month,
         (SELECT COALESCE(SUM(total), 0)::int FROM public.orders o WHERE o.store_id = s.id AND o.status = 'completed' AND o.created_at >= date_trunc('month', now())) AS revenue_this_month,
         (SELECT COUNT(*)::int FROM public.customers c WHERE c.store_id = s.id) AS unique_customers,
         (SELECT COUNT(*)::int FROM public.products p WHERE p.store_id = s.id AND p.is_active) AS active_products,
         (SELECT MAX(created_at) FROM public.orders o WHERE o.store_id = s.id) AS last_order_at
       FROM public.stores s JOIN public.users u ON u.id = s.user_id WHERE s.id = $1`,
      [id]
    )
    if (!rows[0]) return NextResponse.json({ error: 'Store not found' }, { status: 404 })
    const store = rows[0]
    delete store.midtrans_server_key

    const [orders, customers, logs] = await Promise.all([
      db.query('SELECT * FROM public.orders WHERE store_id = $1 ORDER BY created_at DESC LIMIT 30', [id]),
      db.query('SELECT * FROM public.customers WHERE store_id = $1 ORDER BY total_spent DESC LIMIT 100', [id]),
      db.query('SELECT * FROM public.admin_activity_log WHERE target_id = $1 ORDER BY created_at DESC LIMIT 30', [id]),
    ])
    return NextResponse.json({ store, orders: orders.rows, customers: customers.rows, logs: logs.rows })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
