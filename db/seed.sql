-- ============================================================================
-- maret.in — minimal seed data (no personal data). Idempotent.
-- Run after db/schema.sql. Prices are example values: adjust to taste.
-- ============================================================================

-- Plans. stores.plan references plans.name; the code expects
-- 'trial', 'starter', 'pro' and 'lifetime'.
INSERT INTO public.plans (name, display_name, description, price, discount_percent, max_products, max_orders_per_month, is_active, sort_order) VALUES
  ('trial',    'Gratis',   'Untuk mulai jualan: kasir dan toko online dasar.',          0,      0, 30,   100,  true, 0),
  ('starter',  'Starter',  'Untuk usaha kecil yang mulai ramai.',                       49000,  0, 200,  1000, true, 1),
  ('pro',      'Pro',      'Semua fitur untuk usaha yang berkembang.',                  99000,  0, NULL, NULL, true, 2),
  ('lifetime', 'Lifetime', 'Bayar sekali, semua fitur Pro selamanya.',                  999000, 0, NULL, NULL, true, 3)
ON CONFLICT (name) DO NOTHING;

-- Plan features. Keys come from AVAILABLE_FEATURES in app/admin/(portal)/billing/page.tsx.
-- max_products / max_orders_per_month are read as limits by the dashboard, POS and products pages.
INSERT INTO public.plan_features (plan_name, feature_key, feature_label, enabled, limit_value)
SELECT p.plan_name, f.key, f.label, p.enabled, p.limit_value
FROM (VALUES
  ('max_products',         'Batas Produk Aktif'),
  ('max_orders_per_month', 'Batas Transaksi/Bulan'),
  ('pos',                  'Kasir Digital (POS)'),
  ('online_store',         'Toko Online Mandiri'),
  ('sales_reports',        'Laporan Penjualan Lengkap'),
  ('inventory_pro',        'Stok & Inventaris (Pro)'),
  ('staff_management',     'Manajemen Staff & Akses'),
  ('multi_branch',         'Manajemen Multi-Cabang'),
  ('payment_midtrans',     'Integrasi Midtrans (Otomatis)'),
  ('qris_payment',         'Pembayaran QRIS'),
  ('dine_in_qr',           'Dine-in QR Order'),
  ('print_receipt',        'Print Receipt (Cetak Struk)'),
  ('printer_auto',         'Printer Auto Link'),
  ('max_cashiers',         'Batas Kasir Aktif'),
  ('unlimited_banners',    'Batas Banner Toko'),
  ('telegram_notif',       'Notifikasi Telegram'),
  ('order_whatsapp',       'Order via WhatsApp'),
  ('analytics_pro',        'Dashboard Analitik Pro')
) AS f(key, label)
CROSS JOIN LATERAL (
  SELECT plan_name,
         CASE
           WHEN plan_name IN ('pro', 'lifetime') THEN true
           WHEN plan_name = 'starter' THEN f.key NOT IN ('multi_branch', 'payment_midtrans', 'analytics_pro', 'printer_auto')
           ELSE f.key IN ('max_products', 'max_orders_per_month', 'pos', 'online_store', 'print_receipt', 'qris_payment', 'order_whatsapp', 'max_cashiers', 'unlimited_banners')
         END AS enabled,
         CASE f.key
           WHEN 'max_products'         THEN (CASE plan_name WHEN 'trial' THEN 30  WHEN 'starter' THEN 200  ELSE NULL END)
           WHEN 'max_orders_per_month' THEN (CASE plan_name WHEN 'trial' THEN 100 WHEN 'starter' THEN 1000 ELSE NULL END)
           WHEN 'max_cashiers'         THEN (CASE plan_name WHEN 'trial' THEN 1   WHEN 'starter' THEN 3    ELSE NULL END)
           WHEN 'unlimited_banners'    THEN (CASE plan_name WHEN 'trial' THEN 1   WHEN 'starter' THEN 3    ELSE NULL END)
           ELSE NULL
         END AS limit_value
  FROM unnest(ARRAY['trial', 'starter', 'pro', 'lifetime']) AS plan_name
) p
ON CONFLICT (plan_name, feature_key) DO NOTHING;

-- Platform settings read by the landing page / admin / integrations.
INSERT INTO public.platform_settings (key, value, description) VALUES
  ('landing_scarcity',
   '{"total_slots": 100, "remaining_slots": 100, "show_banner": false, "banner_text": "Promo Launch: Sisa {remaining} Slot \"Gratis Selamanya\". Harga akan naik setelah {total} pendaftar."}'::jsonb,
   'Pengaturan sisa kuota dan promo scarcity di landing page'),
  ('shipping_providers', '{}'::jsonb, 'RajaOngkir / shipping provider config (fill api key via admin settings)'),
  ('email_settings',     '{}'::jsonb, 'SMTP / email sender config')
ON CONFLICT (key) DO NOTHING;

-- First super admin: register a normal account through /register, then run
--   INSERT INTO public.super_admins (user_id)
--   SELECT id FROM public.users WHERE email = 'you@example.com';
