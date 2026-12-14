-- ============================================================================
-- maret.in — plain PostgreSQL schema (Postgres 16)
--
-- Reconstructed from every SQL statement the app runs through lib/db.ts
-- (pg Pool + DATABASE_URL) plus the column names the UI reads/writes.
-- No Supabase auth schema, no RLS: authorization happens in the app
-- (lib/auth.ts JWT + lib/api-guard.ts).
--
-- Apply:  psql "$DATABASE_URL" -f db/schema.sql && psql "$DATABASE_URL" -f db/seed.sql
--
-- Notes on types:
--  * Money is stored as integer Rupiah (node-pg returns int4 as JS number;
--    bigint/numeric would come back as strings and break UI math).
--  * Columns the app sends as JS objects are jsonb; columns sent as JS arrays
--    are Postgres arrays (node-pg serialises arrays as array literals).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid() (built in since PG13, kept for older servers)

-- ── Accounts & auth ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.users (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email              text NOT NULL UNIQUE,
  encrypted_password text,                 -- bcrypt hash; NULL for Google-only accounts
  name               text,
  avatar_url         text,
  phone              text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.super_admins (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.password_resets (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email      text NOT NULL,
  token      text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_password_resets_email ON public.password_resets(email);

-- ── Platform (plans, settings, waitlist) ────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.plans (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 text NOT NULL UNIQUE,      -- 'trial' | 'starter' | 'pro' | 'lifetime' (stores.plan points here by name)
  display_name         text NOT NULL,
  description          text,
  price                integer NOT NULL DEFAULT 0,
  discount_percent     integer NOT NULL DEFAULT 0,
  max_products         integer,                   -- NULL = unlimited
  max_orders_per_month integer,                   -- NULL = unlimited
  is_active            boolean NOT NULL DEFAULT true,
  sort_order           integer NOT NULL DEFAULT 0,
  created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.plan_features (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_name     text NOT NULL,                    -- matches plans.name (no FK: 'trial'/'pro' are queried even if absent)
  feature_key   text NOT NULL,
  feature_label text,
  enabled       boolean NOT NULL DEFAULT true,
  limit_value   integer,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_name, feature_key)
);

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text NOT NULL UNIQUE,               -- ON CONFLICT (key)
  value       jsonb,
  description text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.waitlist (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email      text NOT NULL UNIQUE,                -- ON CONFLICT (email)
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_activity_log (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    uuid REFERENCES public.users(id) ON DELETE SET NULL,
  action      text NOT NULL,
  target_type text,
  target_id   text,
  details     jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_activity_created ON public.admin_activity_log(created_at DESC);

CREATE TABLE IF NOT EXISTS public.broadcasts (          -- used only by the (stubbed) admin broadcast page
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title        text NOT NULL,
  message      text NOT NULL,
  type         text NOT NULL DEFAULT 'info',
  target_plans text[] NOT NULL DEFAULT '{}',
  is_active    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- ── Stores ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.stores (
  id                           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                      uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name                         text NOT NULL,
  subdomain                    text NOT NULL UNIQUE,
  description                  text,
  logo_url                     text,
  primary_color                text NOT NULL DEFAULT '#2563EB',
  font_family                  text NOT NULL DEFAULT 'Inter',
  -- status / plan
  status                       text NOT NULL DEFAULT 'active',   -- active | pending_payment | suspended
  plan                         text NOT NULL DEFAULT 'trial',    -- plans.name
  trial_ends_at                timestamptz DEFAULT (now() + interval '30 days'),
  trial_expires_at             timestamptz,                      -- 3-day Pro trial
  max_products                 integer,
  max_orders_per_month         integer,
  max_banners                  integer,
  max_categories               integer,
  admin_notes                  text,
  custom_domain                text,
  custom_domain_status         text,
  -- contact & location
  phone                        text,
  email                        text,
  address                      text,
  city                         text,
  province                     text,
  postal_code                  text,
  instagram_url                text,
  whatsapp_number              text,
  village_code                 text,
  village_name                 text,
  -- shipping
  is_shipping_enabled          boolean NOT NULL DEFAULT true,
  rajaongkir_enabled           boolean NOT NULL DEFAULT false,
  rajaongkir_origin_city_id    text,
  rajaongkir_origin_city_name  text,
  rajaongkir_couriers          text[] NOT NULL DEFAULT '{}',
  rajaongkir_services          jsonb,
  -- business settings
  is_open                      boolean NOT NULL DEFAULT true,
  is_dine_in_enabled           boolean NOT NULL DEFAULT false,
  tax_enabled                  boolean NOT NULL DEFAULT false,
  tax_percent                  double precision NOT NULL DEFAULT 0,
  currency                     text NOT NULL DEFAULT 'IDR',
  -- payment gateway
  active_payment_gateway       text NOT NULL DEFAULT 'manual',   -- manual | midtrans
  midtrans_enabled             boolean NOT NULL DEFAULT false,
  midtrans_mode                text NOT NULL DEFAULT 'sandbox',  -- sandbox | production
  midtrans_server_key          text,
  midtrans_client_key          text,
  -- receipt printer
  printer_paper_size           text NOT NULL DEFAULT '58mm',
  printer_show_logo            boolean NOT NULL DEFAULT true,
  printer_show_address         boolean NOT NULL DEFAULT true,
  printer_show_phone           boolean NOT NULL DEFAULT true,
  printer_footer_text          text,
  printer_auto_print           boolean NOT NULL DEFAULT false,
  printer_bpa_notice_dismissed boolean NOT NULL DEFAULT false,
  created_at                   timestamptz NOT NULL DEFAULT now(),
  updated_at                   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_stores_user_id ON public.stores(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.branches (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name       text NOT NULL,
  address    text,
  city       text,
  phone      text,
  is_main    boolean NOT NULL DEFAULT false,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_branches_store ON public.branches(store_id);

CREATE TABLE IF NOT EXISTS public.branch_billing (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id    uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  store_id     uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  amount       integer NOT NULL DEFAULT 0,
  status       text NOT NULL DEFAULT 'unpaid',
  period_start date,
  period_end   date,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_branch_billing_branch ON public.branch_billing(branch_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.branch_tables (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  branch_id  uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  table_name text NOT NULL,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (branch_id, table_name)
);

CREATE TABLE IF NOT EXISTS public.store_staff (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id           uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  branch_id          uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  user_id            uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name               text,
  role               text NOT NULL DEFAULT 'cashier',  -- owner | manager | cashier | warehouse
  is_active          boolean NOT NULL DEFAULT true,
  invite_email       text,
  invite_accepted_at timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_store_staff_user ON public.store_staff(user_id);

CREATE TABLE IF NOT EXISTS public.store_billing (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id        uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  amount          integer NOT NULL DEFAULT 0,
  discount_amount integer NOT NULL DEFAULT 0,
  period          text,                         -- human label, e.g. 'Desember 2026'
  period_start    date,
  period_end      date,
  status          text NOT NULL DEFAULT 'unpaid',  -- unpaid | pending | paid | overdue
  plan_name       text,
  invoice_number  text,
  payment_method  text,
  payment_date    timestamptz,
  paid_at         timestamptz,
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_store_billing_store ON public.store_billing(store_id);

CREATE TABLE IF NOT EXISTS public.store_banners (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  image_url  text,
  title      text,
  subtitle   text,
  link_url   text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_store_banners_store ON public.store_banners(store_id, sort_order);

CREATE TABLE IF NOT EXISTS public.store_traffic (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  visitor_id text,
  source     text,
  path       text,
  referrer   text,
  metadata   jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_store_traffic_store ON public.store_traffic(store_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.user_feedback (       -- used only by stubbed support/feedback pages
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id    uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES public.users(id) ON DELETE SET NULL,
  category    text,
  subject     text,
  message     text,
  status      text NOT NULL DEFAULT 'open',
  admin_reply text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- ── Catalogue ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id    uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name        text NOT NULL,
  description text,
  image_url   text,
  sort_order  integer NOT NULL DEFAULT 0,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_categories_store ON public.categories(store_id, sort_order);

CREATE TABLE IF NOT EXISTS public.products (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id       uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id    uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  category       text,                         -- free-text category name (UI uses this)
  name           text NOT NULL,
  description    text,
  price          integer NOT NULL DEFAULT 0,
  cost_price     integer NOT NULL DEFAULT 0,   -- HPP
  stock          integer NOT NULL DEFAULT 0,
  image_url      text,
  is_active      boolean NOT NULL DEFAULT true,
  is_digital     boolean NOT NULL DEFAULT false,
  pos_enabled    boolean NOT NULL DEFAULT true,
  online_enabled boolean NOT NULL DEFAULT true,
  weight_gram    integer NOT NULL DEFAULT 500,
  sku            text,
  barcode        text,
  min_stock      integer NOT NULL DEFAULT 5,
  unit           text NOT NULL DEFAULT 'pcs',
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_products_store   ON public.products(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON public.products(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_sku     ON public.products(sku)     WHERE sku IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id     uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  product_id   uuid REFERENCES public.products(id) ON DELETE SET NULL,
  type         text NOT NULL CHECK (type IN ('in', 'out', 'adjustment')),
  qty          integer NOT NULL,
  qty_before   integer NOT NULL DEFAULT 0,
  qty_after    integer NOT NULL DEFAULT 0,
  hpp_per_unit integer NOT NULL DEFAULT 0,
  notes        text,
  reference    text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_movements_store_id   ON public.stock_movements(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movements_product_id ON public.stock_movements(product_id);

-- ── Store settings ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.payment_methods (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id       uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  type           text NOT NULL DEFAULT 'cash',  -- cash | qris | dana | shopeepay | gopay | ovo | bank_transfer | cod | other
  label          text NOT NULL,
  account_name   text,
  account_number text,
  qris_image_url text,
  logo_url       text,
  instructions   text,
  is_active      boolean NOT NULL DEFAULT true,
  sort_order     integer NOT NULL DEFAULT 0,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payment_methods_store ON public.payment_methods(store_id, sort_order);

CREATE TABLE IF NOT EXISTS public.shipping_methods (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id       uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name           text NOT NULL,
  type           text NOT NULL DEFAULT 'flat',  -- flat | free | pickup | custom | dynamic
  flat_rate      integer NOT NULL DEFAULT 0,
  description    text,
  estimated_days text,
  is_active      boolean NOT NULL DEFAULT true,
  sort_order     integer NOT NULL DEFAULT 0,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_shipping_methods_store ON public.shipping_methods(store_id, sort_order);

CREATE TABLE IF NOT EXISTS public.discounts (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id     uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  code         text NOT NULL,
  type         text NOT NULL DEFAULT 'percent',  -- percent | fixed
  value        integer NOT NULL DEFAULT 0,
  min_purchase integer NOT NULL DEFAULT 0,
  max_uses     integer,
  uses_count   integer NOT NULL DEFAULT 0,
  is_active    boolean NOT NULL DEFAULT true,
  expires_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, code)
);

CREATE TABLE IF NOT EXISTS public.notification_settings (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id                   uuid NOT NULL UNIQUE REFERENCES public.stores(id) ON DELETE CASCADE,  -- ON CONFLICT (store_id)
  telegram_enabled           boolean NOT NULL DEFAULT false,
  telegram_bot_token         text,
  telegram_chat_id           text,
  notify_new_order           boolean NOT NULL DEFAULT true,
  notify_payment_success     boolean NOT NULL DEFAULT true,
  notify_order_cancelled     boolean NOT NULL DEFAULT true,
  notify_order_completed     boolean NOT NULL DEFAULT true,
  notify_low_stock           boolean NOT NULL DEFAULT true,
  notify_low_stock_threshold integer NOT NULL DEFAULT 5,
  email_enabled              boolean NOT NULL DEFAULT false,
  email_address              text,
  wame_enabled               boolean NOT NULL DEFAULT false,
  wame_phone                 text,
  sound_enabled              boolean NOT NULL DEFAULT true,
  digital_invoice_wa_enabled boolean NOT NULL DEFAULT false,
  fonnte_enabled             boolean NOT NULL DEFAULT false,
  fonnte_token               text,
  fonnte_target              text,
  created_at                 timestamptz NOT NULL DEFAULT now(),
  updated_at                 timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  title      text NOT NULL,
  message    text,
  type       text NOT NULL DEFAULT 'info',   -- info | success | warning | error | new_order
  is_read    boolean NOT NULL DEFAULT false,
  link       text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_store_id   ON public.notifications(store_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- ── Customers & orders ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.customers (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id     uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name         text,
  phone        text,
  email        text,
  address      text,
  notes        text,
  total_orders integer NOT NULL DEFAULT 0,
  total_spent  integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customers_store_phone_key UNIQUE (store_id, phone)   -- ON CONFLICT (store_id, phone)
);

CREATE TABLE IF NOT EXISTS public.orders (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id           uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  branch_id          uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  staff_id           uuid,                       -- user/staff who rang it up (unconstrained)
  customer_id        uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  order_number       text,
  order_token        text UNIQUE,                -- public receipt/order link token
  source             text NOT NULL DEFAULT 'POS',      -- POS | ONLINE
  status             text NOT NULL DEFAULT 'pending',  -- pending | confirmed | completed | cancelled
  order_mode         text,                       -- delivery | pickup | dine_in
  -- amounts (integer Rupiah)
  subtotal           integer,
  tax_amount         integer NOT NULL DEFAULT 0,
  shipping_cost      integer,
  discount           integer NOT NULL DEFAULT 0,
  discount_amount    integer NOT NULL DEFAULT 0,
  total              integer NOT NULL DEFAULT 0,
  total_amount       integer,
  discount_id        uuid REFERENCES public.discounts(id) ON DELETE SET NULL,
  voucher_id         uuid REFERENCES public.discounts(id) ON DELETE SET NULL,
  -- customer snapshot
  customer_name      text,
  customer_phone     text,
  customer_email     text,
  customer_address   text,
  notes              text,
  -- payment
  payment_method     text,
  payment_detail     jsonb,
  payment_details    jsonb,
  payment_status     text NOT NULL DEFAULT 'unpaid',   -- unpaid | pending | paid | failed | expired
  midtrans_order_id  text,
  payment_url        text,
  payment_token      text,
  paid_at            timestamptz,
  -- shipping / dine-in
  shipping_method    text,
  shipping_method_id uuid REFERENCES public.shipping_methods(id) ON DELETE SET NULL,
  shipping_courier   text,
  shipping_service   text,
  shipping_address   text,
  tracking_number    text,
  is_dine_in         boolean NOT NULL DEFAULT false,
  table_number       text,
  struk_wa_sent      boolean NOT NULL DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_orders_store_created ON public.orders(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created       ON public.orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_branch        ON public.orders(branch_id);

CREATE TABLE IF NOT EXISTS public.order_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id   uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text,      -- written by POS + /api/public/checkout
  name         text,      -- written by /api/public/orders (legacy path)
  qty          integer NOT NULL DEFAULT 1,
  price        integer NOT NULL DEFAULT 0,
  image_url    text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- Two code paths write the item name to different columns; keep both filled
-- so receipts/order views work whichever path created the row.
CREATE OR REPLACE FUNCTION public.order_items_fill_name() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.product_name := COALESCE(NEW.product_name, NEW.name);
  NEW.name         := COALESCE(NEW.name, NEW.product_name);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_order_items_fill_name ON public.order_items;
CREATE TRIGGER trg_order_items_fill_name
  BEFORE INSERT OR UPDATE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.order_items_fill_name();
