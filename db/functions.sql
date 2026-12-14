-- ============================================================================
-- Analytics SQL functions for the dashboard (/analytics page).
--
-- The page calls POST /api/analytics, which runs
--   SELECT public.<fn>(p_store_id => $1 [, p_start_date => $2] [, p_end_date => $3])
-- and hands the returned JSON to the UI as `data`. The function names and the
-- parameters each one takes must match the FUNCTIONS map in
-- app/api/analytics/route.ts.
--
-- Apply after db/schema.sql (safe to re-run, everything is CREATE OR REPLACE):
--   psql "$DATABASE_URL" -f db/functions.sql
--
-- Conventions:
--   * Revenue only counts orders with status <> 'cancelled'. Amounts are integer Rupiah.
--   * Lists are always JSON arrays ('[]' when empty), never null.
--   * Day/hour buckets use the time zone returned by public.analytics_tz()
--     (default Asia/Jakarta). Change it there if your stores run elsewhere.
--   * Digital products (is_digital) are left out of stock metrics.
-- ============================================================================

-- Time zone used for day and hour buckets.
CREATE OR REPLACE FUNCTION public.analytics_tz() RETURNS text
LANGUAGE sql IMMUTABLE AS $$ SELECT 'Asia/Jakarta'::text $$;

-- ---------------------------------------------------------------------------
-- Ringkasan (summary) tab
-- ---------------------------------------------------------------------------

-- [ { total_revenue, paid_revenue, total_orders, paid_orders, unpaid_orders,
--     items_sold, avg_order_value } ] for orders in [p_start_date, p_end_date).
CREATE OR REPLACE FUNCTION public.get_order_stats_range(p_store_id uuid, p_start_date timestamptz, p_end_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  WITH o AS (
    SELECT id, total, payment_status
    FROM public.orders
    WHERE store_id = p_store_id AND status <> 'cancelled'
      AND created_at >= p_start_date AND created_at < p_end_date
  )
  SELECT json_build_array(json_build_object(
    'total_revenue',   COALESCE((SELECT sum(total) FROM o), 0),
    'paid_revenue',    COALESCE((SELECT sum(total) FROM o WHERE payment_status = 'paid'), 0),
    'total_orders',    (SELECT count(*) FROM o),
    'paid_orders',     (SELECT count(*) FROM o WHERE payment_status = 'paid'),
    'unpaid_orders',   (SELECT count(*) FROM o WHERE payment_status <> 'paid'),
    'items_sold',      COALESCE((SELECT sum(oi.qty) FROM public.order_items oi JOIN o ON o.id = oi.order_id), 0),
    'avg_order_value', COALESCE((SELECT round(avg(total)) FROM o), 0)
  ))
$$;

-- Same as get_order_stats_range, from p_start_date until now.
CREATE OR REPLACE FUNCTION public.get_order_stats(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT public.get_order_stats_range(p_store_id, p_start_date, 'infinity'::timestamptz)
$$;

-- [ { date: 'YYYY-MM-DD', revenue, orders } ] one row per day, days without orders included.
CREATE OR REPLACE FUNCTION public.get_revenue_chart_data(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  WITH days AS (
    SELECT d::date AS day
    FROM generate_series((p_start_date AT TIME ZONE public.analytics_tz())::date,
                         (now() AT TIME ZONE public.analytics_tz())::date,
                         interval '1 day') d
  ),
  agg AS (
    SELECT (created_at AT TIME ZONE public.analytics_tz())::date AS day,
           sum(total) AS revenue, count(*) AS orders
    FROM public.orders
    WHERE store_id = p_store_id AND status <> 'cancelled' AND created_at >= p_start_date
    GROUP BY 1
  )
  SELECT COALESCE(json_agg(json_build_object(
           'date',    to_char(days.day, 'YYYY-MM-DD'),
           'revenue', COALESCE(agg.revenue, 0),
           'orders',  COALESCE(agg.orders, 0)
         ) ORDER BY days.day), '[]'::json)
  FROM days LEFT JOIN agg USING (day)
$$;

-- [ { source: 'POS'|'ONLINE', orders, revenue } ]
CREATE OR REPLACE FUNCTION public.get_source_breakdown(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object('source', source, 'orders', orders, 'revenue', revenue)
                           ORDER BY revenue DESC), '[]'::json)
  FROM (
    SELECT COALESCE(source, 'POS') AS source, count(*) AS orders, sum(total) AS revenue
    FROM public.orders
    WHERE store_id = p_store_id AND status <> 'cancelled' AND created_at >= p_start_date
    GROUP BY 1
  ) s
$$;

-- [ { payment_method, orders, revenue } ]  (missing method reported as 'lainnya')
CREATE OR REPLACE FUNCTION public.get_payment_breakdown(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object('payment_method', payment_method, 'orders', orders, 'revenue', revenue)
                           ORDER BY revenue DESC), '[]'::json)
  FROM (
    SELECT COALESCE(NULLIF(payment_method, ''), 'lainnya') AS payment_method,
           count(*) AS orders, sum(total) AS revenue
    FROM public.orders
    WHERE store_id = p_store_id AND status <> 'cancelled' AND created_at >= p_start_date
    GROUP BY 1
  ) s
$$;

-- [ { product_id, product_name, qty_sold, revenue } ] top 10 by quantity.
CREATE OR REPLACE FUNCTION public.get_top_products(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object(
           'product_id', product_id, 'product_name', product_name,
           'qty_sold', qty_sold, 'revenue', revenue
         ) ORDER BY qty_sold DESC, revenue DESC), '[]'::json)
  FROM (
    SELECT oi.product_id,
           COALESCE(max(p.name), max(oi.product_name), max(oi.name), 'Produk') AS product_name,
           sum(oi.qty) AS qty_sold, sum(oi.qty * oi.price) AS revenue
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    LEFT JOIN public.products p ON p.id = oi.product_id
    WHERE o.store_id = p_store_id AND o.status <> 'cancelled' AND o.created_at >= p_start_date
    GROUP BY oi.product_id, CASE WHEN oi.product_id IS NULL THEN COALESCE(oi.product_name, oi.name) END
    ORDER BY qty_sold DESC, revenue DESC
    LIMIT 10
  ) t
$$;

-- [ { hour: 0..23, orders, revenue } ] always 24 rows.
CREATE OR REPLACE FUNCTION public.get_hourly_stats(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  WITH agg AS (
    SELECT extract(hour FROM created_at AT TIME ZONE public.analytics_tz())::int AS hour,
           count(*) AS orders, sum(total) AS revenue
    FROM public.orders
    WHERE store_id = p_store_id AND status <> 'cancelled' AND created_at >= p_start_date
    GROUP BY 1
  )
  SELECT json_agg(json_build_object('hour', h, 'orders', COALESCE(agg.orders, 0), 'revenue', COALESCE(agg.revenue, 0))
                  ORDER BY h)
  FROM generate_series(0, 23) h LEFT JOIN agg ON agg.hour = h
$$;

-- ---------------------------------------------------------------------------
-- Produk tab
-- ---------------------------------------------------------------------------

-- [ { product_id, product_name, qty_sold, revenue, gross_profit, current_stock } ] top 20 by revenue.
-- gross_profit is null when the product has no cost price (HPP); current_stock null for deleted products.
CREATE OR REPLACE FUNCTION public.get_analytics_top_products_detailed(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object(
           'product_id', product_id, 'product_name', product_name, 'qty_sold', qty_sold,
           'revenue', revenue, 'gross_profit', gross_profit, 'current_stock', current_stock
         ) ORDER BY revenue DESC, qty_sold DESC), '[]'::json)
  FROM (
    SELECT oi.product_id,
           COALESCE(max(p.name), max(oi.product_name), max(oi.name), 'Produk') AS product_name,
           sum(oi.qty) AS qty_sold,
           sum(oi.qty * oi.price) AS revenue,
           CASE WHEN max(p.cost_price) > 0
                THEN sum(oi.qty * oi.price) - sum(oi.qty) * max(p.cost_price) END AS gross_profit,
           max(p.stock) AS current_stock
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    LEFT JOIN public.products p ON p.id = oi.product_id
    WHERE o.store_id = p_store_id AND o.status <> 'cancelled' AND o.created_at >= p_start_date
    GROUP BY oi.product_id, CASE WHEN oi.product_id IS NULL THEN COALESCE(oi.product_name, oi.name) END
    ORDER BY revenue DESC, qty_sold DESC
    LIMIT 20
  ) t
$$;

-- [ { category, revenue, orders, qty_sold } ]
CREATE OR REPLACE FUNCTION public.get_analytics_category_performance(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object('category', category, 'revenue', revenue, 'orders', orders, 'qty_sold', qty_sold)
                           ORDER BY revenue DESC), '[]'::json)
  FROM (
    SELECT COALESCE(NULLIF(p.category, ''), c.name, 'Tanpa Kategori') AS category,
           sum(oi.qty * oi.price) AS revenue,
           count(DISTINCT o.id) AS orders,
           sum(oi.qty) AS qty_sold
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    LEFT JOIN public.products p ON p.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = p.category_id
    WHERE o.store_id = p_store_id AND o.status <> 'cancelled' AND o.created_at >= p_start_date
    GROUP BY 1
  ) t
$$;

-- [ { id, name, price, stock, category } ] active products with no sale in the period
-- (max 50, most stock first).
CREATE OR REPLACE FUNCTION public.get_analytics_slow_moving_products(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object('id', id, 'name', name, 'price', price, 'stock', stock, 'category', category)
                           ORDER BY stock DESC, name), '[]'::json)
  FROM (
    SELECT p.id, p.name, p.price, p.stock, p.category
    FROM public.products p
    WHERE p.store_id = p_store_id AND p.is_active
      AND NOT EXISTS (
        SELECT 1 FROM public.order_items oi
        JOIN public.orders o ON o.id = oi.order_id
        WHERE oi.product_id = p.id AND o.status <> 'cancelled' AND o.created_at >= p_start_date
      )
    ORDER BY p.stock DESC, p.name
    LIMIT 50
  ) t
$$;

-- [ { id, name, sku, stock, min_stock } ] active physical products with stock <= min_stock.
CREATE OR REPLACE FUNCTION public.get_analytics_low_stock(p_store_id uuid)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object('id', id, 'name', name, 'sku', sku, 'stock', stock, 'min_stock', min_stock)
                           ORDER BY stock, name), '[]'::json)
  FROM public.products
  WHERE store_id = p_store_id AND is_active AND NOT is_digital AND stock <= min_stock
$$;

-- ---------------------------------------------------------------------------
-- Pelanggan tab
-- ---------------------------------------------------------------------------

-- Matches an order to a customer row: by customer_id, else by phone within the store.
-- Used by the customer functions below.
CREATE OR REPLACE FUNCTION public.analytics_order_customer(p_store_id uuid, p_customer_id uuid, p_phone text)
RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT COALESCE(
    p_customer_id,
    (SELECT c.id FROM public.customers c
     WHERE c.store_id = p_store_id AND p_phone IS NOT NULL AND p_phone <> '' AND c.phone = p_phone
     LIMIT 1)
  )
$$;

-- { total_customers, new_customers, repeat_customers, active_customers, total_period_revenue }
-- total/repeat are all-time (repeat = 2+ orders); new = created in the period;
-- active = customers with an order in the period; revenue = all non-cancelled orders in the period.
CREATE OR REPLACE FUNCTION public.get_analytics_customer_stats(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT json_build_object(
    'total_customers',      (SELECT count(*) FROM public.customers WHERE store_id = p_store_id),
    'new_customers',        (SELECT count(*) FROM public.customers WHERE store_id = p_store_id AND created_at >= p_start_date),
    'repeat_customers',     (SELECT count(*) FROM public.customers WHERE store_id = p_store_id AND total_orders >= 2),
    'active_customers',     (SELECT count(DISTINCT public.analytics_order_customer(store_id, customer_id, customer_phone))
                             FROM public.orders
                             WHERE store_id = p_store_id AND status <> 'cancelled' AND created_at >= p_start_date),
    'total_period_revenue', COALESCE((SELECT sum(total) FROM public.orders
                                      WHERE store_id = p_store_id AND status <> 'cancelled' AND created_at >= p_start_date), 0)
  )
$$;

-- [ { date: 'YYYY-MM-DD', new_customers } ] one row per day, empty days included.
CREATE OR REPLACE FUNCTION public.get_analytics_customer_growth(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  WITH days AS (
    SELECT d::date AS day
    FROM generate_series((p_start_date AT TIME ZONE public.analytics_tz())::date,
                         (now() AT TIME ZONE public.analytics_tz())::date,
                         interval '1 day') d
  ),
  agg AS (
    SELECT (created_at AT TIME ZONE public.analytics_tz())::date AS day, count(*) AS n
    FROM public.customers
    WHERE store_id = p_store_id AND created_at >= p_start_date
    GROUP BY 1
  )
  SELECT COALESCE(json_agg(json_build_object('date', to_char(days.day, 'YYYY-MM-DD'), 'new_customers', COALESCE(agg.n, 0))
                           ORDER BY days.day), '[]'::json)
  FROM days LEFT JOIN agg USING (day)
$$;

-- [ { id, name, email, phone, total_orders, total_spent, avg_order, last_order } ]
-- top 10 by spend within the period (orders matched by customer_id or phone).
CREATE OR REPLACE FUNCTION public.get_analytics_top_customers(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object(
           'id', c.id, 'name', COALESCE(c.name, 'Pelanggan'), 'email', c.email, 'phone', c.phone,
           'total_orders', t.total_orders, 'total_spent', t.total_spent,
           'avg_order', t.avg_order, 'last_order', t.last_order
         ) ORDER BY t.total_spent DESC, t.total_orders DESC), '[]'::json)
  FROM (
    SELECT cid, count(*) AS total_orders, sum(total) AS total_spent,
           round(avg(total)) AS avg_order, max(created_at) AS last_order
    FROM (
      SELECT public.analytics_order_customer(store_id, customer_id, customer_phone) AS cid, total, created_at
      FROM public.orders
      WHERE store_id = p_store_id AND status <> 'cancelled' AND created_at >= p_start_date
    ) o
    WHERE cid IS NOT NULL
    GROUP BY cid
    ORDER BY total_spent DESC, total_orders DESC
    LIMIT 10
  ) t
  JOIN public.customers c ON c.id = t.cid
$$;

-- [ { segment: '1x'|'2-3x'|'4x+', customers } ] all three rows always present (all-time order counts).
CREATE OR REPLACE FUNCTION public.get_analytics_customer_segments(p_store_id uuid)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT json_agg(json_build_object('segment', s.segment, 'customers', COALESCE(n.customers, 0)) ORDER BY s.ord)
  FROM (VALUES ('1x', 1), ('2-3x', 2), ('4x+', 3)) s(segment, ord)
  LEFT JOIN (
    SELECT CASE WHEN total_orders >= 4 THEN '4x+' WHEN total_orders >= 2 THEN '2-3x' ELSE '1x' END AS segment,
           count(*) AS customers
    FROM public.customers
    WHERE store_id = p_store_id AND total_orders >= 1
    GROUP BY 1
  ) n ON n.segment = s.segment
$$;

-- ---------------------------------------------------------------------------
-- Inventori tab
-- ---------------------------------------------------------------------------

-- { total_active, low_stock, out_of_stock, inventory_value }
-- low_stock = 0 < stock <= min_stock; inventory_value = sum(stock * cost_price) for products with HPP.
CREATE OR REPLACE FUNCTION public.get_analytics_inventory_summary(p_store_id uuid)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT json_build_object(
    'total_active',    count(*),
    'low_stock',       count(*) FILTER (WHERE NOT is_digital AND stock > 0 AND stock <= min_stock),
    'out_of_stock',    count(*) FILTER (WHERE NOT is_digital AND stock <= 0),
    'inventory_value', COALESCE(sum(stock::bigint * cost_price) FILTER (WHERE NOT is_digital AND stock > 0 AND cost_price > 0), 0)
  )
  FROM public.products
  WHERE store_id = p_store_id AND is_active
$$;

-- [ { status: 'Habis'|'Kritis'|'Rendah'|'Normal'|'Aman', count } ] all five rows always present.
-- Habis <= 0; Kritis 1-3 and <= min_stock; Rendah <= min_stock; Normal <= 3x min_stock; Aman above.
CREATE OR REPLACE FUNCTION public.get_analytics_stock_distribution(p_store_id uuid)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT json_agg(json_build_object('status', s.status, 'count', COALESCE(n.cnt, 0)) ORDER BY s.ord)
  FROM (VALUES ('Habis', 1), ('Kritis', 2), ('Rendah', 3), ('Normal', 4), ('Aman', 5)) s(status, ord)
  LEFT JOIN (
    SELECT CASE
             WHEN stock <= 0 THEN 'Habis'
             WHEN stock <= min_stock AND stock <= 3 THEN 'Kritis'
             WHEN stock <= min_stock THEN 'Rendah'
             WHEN stock <= min_stock * 3 THEN 'Normal'
             ELSE 'Aman'
           END AS status,
           count(*) AS cnt
    FROM public.products
    WHERE store_id = p_store_id AND is_active AND NOT is_digital
    GROUP BY 1
  ) n ON n.status = s.status
$$;

-- [ { id, name, sku, category, stock, min_stock, price, cost_price, inventory_value,
--     stock_status: 'Habis'|'Menipis'|'Normal' } ] all active physical products.
CREATE OR REPLACE FUNCTION public.get_analytics_inventory_full(p_store_id uuid)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object(
           'id', id, 'name', name, 'sku', sku, 'category', category,
           'stock', stock, 'min_stock', min_stock, 'price', price, 'cost_price', cost_price,
           'inventory_value', GREATEST(stock, 0)::bigint * cost_price,
           'stock_status', CASE WHEN stock <= 0 THEN 'Habis' WHEN stock <= min_stock THEN 'Menipis' ELSE 'Normal' END
         ) ORDER BY stock, name), '[]'::json)
  FROM public.products
  WHERE store_id = p_store_id AND is_active AND NOT is_digital
$$;

-- [ { type: 'in'|'out'|'adjustment', movements, total_qty } ] all three rows always present.
CREATE OR REPLACE FUNCTION public.get_analytics_stock_movements_summary(p_store_id uuid, p_start_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT json_agg(json_build_object('type', t.type, 'movements', COALESCE(n.movements, 0), 'total_qty', COALESCE(n.total_qty, 0))
                  ORDER BY t.ord)
  FROM (VALUES ('in', 1), ('out', 2), ('adjustment', 3)) t(type, ord)
  LEFT JOIN (
    SELECT type, count(*) AS movements, sum(qty) AS total_qty
    FROM public.stock_movements
    WHERE store_id = p_store_id AND created_at >= p_start_date
    GROUP BY type
  ) n ON n.type = t.type
$$;

-- ---------------------------------------------------------------------------
-- Reach & Traffic tab (store_traffic rows with event_type = 'view')
-- ---------------------------------------------------------------------------

-- [ { source, visit_count, unique_visitors } ]
CREATE OR REPLACE FUNCTION public.get_store_traffic_sources(p_store_id uuid, p_start_date timestamptz, p_end_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  SELECT COALESCE(json_agg(json_build_object('source', source, 'visit_count', visit_count, 'unique_visitors', unique_visitors)
                           ORDER BY visit_count DESC), '[]'::json)
  FROM (
    SELECT COALESCE(NULLIF(lower(source), ''), 'direct') AS source,
           count(*) AS visit_count,
           count(DISTINCT visitor_id) AS unique_visitors
    FROM public.store_traffic
    WHERE store_id = p_store_id AND event_type = 'view'
      AND created_at >= p_start_date AND created_at <= p_end_date
    GROUP BY 1
  ) s
$$;

-- [ { visit_date: 'YYYY-MM-DD', total_views, unique_visitors } ] one row per day, empty days included.
CREATE OR REPLACE FUNCTION public.get_store_traffic_daily(p_store_id uuid, p_start_date timestamptz, p_end_date timestamptz)
RETURNS json LANGUAGE sql STABLE AS $$
  WITH days AS (
    SELECT d::date AS day
    FROM generate_series((p_start_date AT TIME ZONE public.analytics_tz())::date,
                         (p_end_date AT TIME ZONE public.analytics_tz())::date,
                         interval '1 day') d
  ),
  agg AS (
    SELECT (created_at AT TIME ZONE public.analytics_tz())::date AS day,
           count(*) AS total_views, count(DISTINCT visitor_id) AS unique_visitors
    FROM public.store_traffic
    WHERE store_id = p_store_id AND event_type = 'view'
      AND created_at >= p_start_date AND created_at <= p_end_date
    GROUP BY 1
  )
  SELECT COALESCE(json_agg(json_build_object(
           'visit_date', to_char(days.day, 'YYYY-MM-DD'),
           'total_views', COALESCE(agg.total_views, 0),
           'unique_visitors', COALESCE(agg.unique_visitors, 0)
         ) ORDER BY days.day), '[]'::json)
  FROM days LEFT JOIN agg USING (day)
$$;
