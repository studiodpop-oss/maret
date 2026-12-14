import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validateStoreAccess } from '@/lib/api-guard'

// SQL functions from db/functions.sql the analytics dashboard may call, with their optional params.
const FUNCTIONS: Record<string, ('p_start_date' | 'p_end_date')[]> = {
  get_order_stats: ['p_start_date'],
  get_order_stats_range: ['p_start_date', 'p_end_date'],
  get_revenue_chart_data: ['p_start_date'],
  get_source_breakdown: ['p_start_date'],
  get_payment_breakdown: ['p_start_date'],
  get_top_products: ['p_start_date'],
  get_hourly_stats: ['p_start_date'],
  get_analytics_top_products_detailed: ['p_start_date'],
  get_analytics_category_performance: ['p_start_date'],
  get_analytics_slow_moving_products: ['p_start_date'],
  get_analytics_low_stock: [],
  get_analytics_customer_stats: ['p_start_date'],
  get_analytics_customer_growth: ['p_start_date'],
  get_analytics_top_customers: ['p_start_date'],
  get_analytics_customer_segments: [],
  get_analytics_inventory_summary: [],
  get_analytics_stock_distribution: [],
  get_analytics_inventory_full: [],
  get_analytics_stock_movements_summary: ['p_start_date'],
  get_store_traffic_sources: ['p_start_date', 'p_end_date'],
  get_store_traffic_daily: ['p_start_date', 'p_end_date'],
}

/** POST { fn, params: { p_store_id, p_start_date?, p_end_date? } } → { data } (same shape as a Supabase rpc). */
export async function POST(req: NextRequest) {
  const { fn, params } = await req.json().catch(() => ({}))
  const allowed = FUNCTIONS[fn as string]
  if (!allowed) return NextResponse.json({ data: null, error: 'Unknown function' }, { status: 400 })

  const storeId = params?.p_store_id
  const { isValid, response } = await validateStoreAccess(storeId, 'analytics')
  if (!isValid) return response

  const args = ['p_store_id => $1::uuid']
  const values: any[] = [storeId]
  for (const name of allowed) {
    const raw = params?.[name]
    const date = raw ? new Date(raw) : null
    if (!date || isNaN(date.getTime())) return NextResponse.json({ data: null, error: `${name} required` }, { status: 400 })
    values.push(date.toISOString())
    args.push(`${name} => $${values.length}::timestamptz`)
  }

  try {
    const { rows } = await db.query(`SELECT public.${fn}(${args.join(', ')}) AS result`, values)
    return NextResponse.json({ data: rows[0]?.result ?? null, error: null })
  } catch (error: any) {
    console.error(`[analytics] ${fn} failed:`, error.message)
    return NextResponse.json({ data: null, error: 'Analytics query failed' }, { status: 500 })
  }
}
