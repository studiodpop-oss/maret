-- ============================================================================
-- maret.in — demo data (optional). Run after schema.sql, functions.sql, seed.sql.
--
--   Login:  demo@example.com / demo12345
--   Store:  "Toko Demo" at /store-preview/demo
--
-- All data is fictional. The password hash is generated here at seed time
-- (pgcrypto bcrypt), so no hash is stored in the repository.
-- Idempotent: re-running does nothing once the demo user exists.
-- ============================================================================

DO $$
DECLARE
  v_user  uuid;
  v_store uuid;
  v_cat_kopi uuid;
  v_cat_non  uuid;
  v_cat_roti uuid;
  v_cat_snack uuid;
  v_order uuid;
  v_p1 uuid; v_p2 uuid; v_p5 uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.users WHERE email = 'demo@example.com') THEN
    RAISE NOTICE 'demo data already present, skipping';
    RETURN;
  END IF;

  INSERT INTO public.users (email, encrypted_password, name, phone)
  VALUES ('demo@example.com', crypt('demo12345', gen_salt('bf', 10)), 'Budi Santoso', '0812-0000-0001')
  RETURNING id INTO v_user;

  INSERT INTO public.stores (user_id, name, subdomain, description, primary_color, plan, status,
                             phone, email, address, city, province, whatsapp_number, is_open,
                             printer_footer_text)
  VALUES (v_user, 'Toko Demo', 'demo', 'Kedai kopi & roti contoh untuk mencoba maret.in.', '#3D1F0D', 'pro', 'active',
          '0812-0000-0001', 'toko@example.com', 'Jl. Contoh No. 1', 'Kota Contoh', 'Jawa Barat', '081200000001', true,
          'Terima kasih sudah belanja di Toko Demo!')
  RETURNING id INTO v_store;

  INSERT INTO public.categories (store_id, name, sort_order) VALUES (v_store, 'Kopi', 0)     RETURNING id INTO v_cat_kopi;
  INSERT INTO public.categories (store_id, name, sort_order) VALUES (v_store, 'Non-Kopi', 1) RETURNING id INTO v_cat_non;
  INSERT INTO public.categories (store_id, name, sort_order) VALUES (v_store, 'Roti', 2)     RETURNING id INTO v_cat_roti;
  INSERT INTO public.categories (store_id, name, sort_order) VALUES (v_store, 'Camilan', 3)  RETURNING id INTO v_cat_snack;

  INSERT INTO public.products (store_id, category_id, category, name, description, price, cost_price, stock, sku, unit)
  VALUES (v_store, v_cat_kopi, 'Kopi', 'Kopi Susu Gula Aren', 'Espresso, susu segar, gula aren.', 22000, 9000, 50, 'KP-001', 'cup')
  RETURNING id INTO v_p1;
  INSERT INTO public.products (store_id, category_id, category, name, description, price, cost_price, stock, sku, unit)
  VALUES (v_store, v_cat_kopi, 'Kopi', 'Americano', 'Double shot espresso dan air panas.', 18000, 6000, 50, 'KP-002', 'cup')
  RETURNING id INTO v_p2;
  INSERT INTO public.products (store_id, category_id, category, name, description, price, cost_price, stock, sku, unit) VALUES
    (v_store, v_cat_kopi,  'Kopi',     'Cappuccino',        'Espresso dengan foam susu.',       25000, 10000, 40, 'KP-003', 'cup'),
    (v_store, v_cat_non,   'Non-Kopi', 'Matcha Latte',      'Matcha dan susu segar.',           27000, 11000, 30, 'NK-001', 'cup');
  INSERT INTO public.products (store_id, category_id, category, name, description, price, cost_price, stock, sku, unit)
  VALUES (v_store, v_cat_non, 'Non-Kopi', 'Es Teh Lemon', 'Teh melati dengan perasan lemon.', 12000, 3000, 60, 'NK-002', 'cup')
  RETURNING id INTO v_p5;
  INSERT INTO public.products (store_id, category_id, category, name, description, price, cost_price, stock, sku, unit, min_stock) VALUES
    (v_store, v_cat_roti,  'Roti',     'Croissant Mentega', 'Croissant renyah, dipanggang tiap pagi.', 20000, 8000, 15, 'RT-001', 'pcs', 5),
    (v_store, v_cat_roti,  'Roti',     'Roti Bakar Cokelat','Roti tebal dengan selai cokelat.',        17000, 6000,  3, 'RT-002', 'pcs', 5),
    (v_store, v_cat_snack, 'Camilan',  'Kentang Goreng',    'Kentang goreng dengan saus sambal.',      15000, 5000, 25, 'CM-001', 'porsi', 5);

  INSERT INTO public.payment_methods (store_id, type, label, account_name, account_number, instructions, sort_order) VALUES
    (v_store, 'cash',          'Bayar di Tempat (Tunai)', NULL,        NULL,        NULL, 0),
    (v_store, 'bank_transfer', 'Transfer Bank (contoh)',  'Toko Demo', '0000000000', 'Contoh saja, jangan transfer ke rekening ini.', 1);

  INSERT INTO public.shipping_methods (store_id, name, type, flat_rate, description, estimated_days, sort_order) VALUES
    (v_store, 'Ambil di Toko',  'pickup', 0,     'Ambil sendiri di kasir.', NULL,    0),
    (v_store, 'Kurir Toko',     'flat',   10000, 'Antar dalam kota.',       '1 hari', 1);

  INSERT INTO public.discounts (store_id, code, type, value, min_purchase, max_uses)
  VALUES (v_store, 'HEMAT10', 'percent', 10, 30000, 100);

  INSERT INTO public.notification_settings (store_id) VALUES (v_store);

  -- Two example orders so the dashboard is not empty.
  INSERT INTO public.customers (store_id, name, phone, email, total_orders, total_spent)
  VALUES (v_store, 'Siti Rahma', '0812-0000-0002', 'siti@example.com', 1, 34000);

  INSERT INTO public.orders (store_id, order_number, order_token, source, status, payment_status, payment_method,
                             subtotal, total, total_amount, customer_name, staff_id, paid_at, created_at)
  VALUES (v_store, 'INV/DEMO/0001', encode(gen_random_bytes(16), 'hex'), 'POS', 'completed', 'paid', 'cash',
          40000, 40000, 40000, NULL, v_user, now() - interval '1 day', now() - interval '1 day')
  RETURNING id INTO v_order;
  INSERT INTO public.order_items (order_id, product_id, product_name, qty, price) VALUES
    (v_order, v_p1, 'Kopi Susu Gula Aren', 1, 22000),
    (v_order, v_p2, 'Americano',           1, 18000);

  INSERT INTO public.orders (store_id, order_number, order_token, source, status, payment_status, payment_method,
                             order_mode, subtotal, total, total_amount, customer_name, customer_phone, customer_email,
                             customer_address, created_at)
  VALUES (v_store, 'WEB/DEMO/0002', encode(gen_random_bytes(16), 'hex'), 'ONLINE', 'pending', 'unpaid', 'Bayar di Tempat (Tunai)',
          'delivery', 34000, 34000, 34000, 'Siti Rahma', '0812-0000-0002', 'siti@example.com',
          'Jl. Contoh No. 2, Kota Contoh', now() - interval '2 hours')
  RETURNING id INTO v_order;
  INSERT INTO public.order_items (order_id, product_id, product_name, qty, price) VALUES
    (v_order, v_p1, 'Kopi Susu Gula Aren', 1, 22000),
    (v_order, v_p5, 'Es Teh Lemon',        1, 12000);

  RAISE NOTICE 'demo store created: /store-preview/demo (demo@example.com / demo12345)';
END $$;
