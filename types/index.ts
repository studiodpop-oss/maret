export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

// ─── Core ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  created_at: string
}

export interface Store {
  id: string
  user_id: string
  name: string
  subdomain: string
  description: string | null
  logo_url: string | null
  primary_color: string
  font_family: string
  printer_paper_size?: '58mm' | '80mm'
  printer_show_logo?: boolean
  printer_show_address?: boolean
  printer_show_phone?: boolean
  printer_footer_text?: string | null
  printer_auto_print?: boolean
  printer_bpa_notice_dismissed?: boolean
  // Contact & location
  phone: string | null
  address: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  instagram_url: string | null
  whatsapp_number: string | null
  // Shipping origin
  village_code: string | null
  village_name: string | null
  rajaongkir_enabled: boolean
  rajaongkir_origin_city_id: string | null
  rajaongkir_origin_city_name: string | null
  rajaongkir_couriers: string[]
  // Business settings
  is_open: boolean
  tax_enabled: boolean
  tax_percent: number
  currency: string
  plan?: string | null
  midtrans_enabled?: boolean
  trial_expires_at?: string | null
  midtrans_mode?: 'sandbox' | 'production'
  midtrans_server_key?: string | null
  midtrans_client_key?: string | null
  active_payment_gateway?: 'manual' | 'midtrans'
  // Order modes
  is_shipping_enabled: boolean
  is_dine_in_enabled: boolean
  max_products?: number
  max_orders_per_month?: number
  max_banners?: number
  max_categories?: number
  rajaongkir_services?: Record<string, string[]> | null
  created_at: string
}

export interface Product {
  id: string
  store_id: string
  name: string
  price: number
  stock: number
  description: string | null
  image_url: string | null
  category: string | null
  is_active: boolean
  is_digital: boolean
  pos_enabled: boolean
  online_enabled: boolean
  cost_price: number
  weight_gram: number
  // Warehouse fields
  sku: string | null
  barcode: string | null
  min_stock: number
  unit: string
  created_at: string
}

export interface StockMovement {
  id: string
  store_id: string
  product_id: string | null
  type: 'in' | 'out' | 'adjustment'
  qty: number
  qty_before: number
  qty_after: number
  hpp_per_unit: number
  notes: string | null
  reference: string | null
  created_at: string
  product?: { name: string; unit: string } | null
}

export interface Order {
  id: string
  store_id: string
  branch_id?: string | null
  total: number
  source: 'POS' | 'ONLINE'
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  customer_name: string | null
  customer_phone: string | null
  customer_address: string | null
  customer_email: string | null
  discount: number
  discount_id: string | null
  shipping_cost: number | null
  payment_method: string
  payment_detail: any | null
  order_token: string | null
  notes: string | null
  midtrans_order_id?: string | null
  payment_url?: string | null
  payment_token?: string | null
  payment_status?: 'pending' | 'paid' | 'failed' | 'expired'
  paid_at?: string | null
  // Dine-in support
  is_dine_in: boolean
  table_number: string | null
  order_number: string | null
  total_amount: number
  discount_amount: number
  tracking_number?: string | null
  created_at: string
  order_items?: OrderItem[]
  branches?: { name: string } | null
}

export interface Branch {
  id: string
  store_id: string
  name: string
  address: string | null
  city: string | null
  phone: string | null
  is_main: boolean
  is_active: boolean
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string | null
  product_name: string
  qty: number
  price: number
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface PaymentMethod {
  id: string
  store_id: string
  type: 'cash' | 'qris' | 'dana' | 'shopeepay' | 'gopay' | 'ovo' | 'bank_transfer' | 'cod' | 'other'
  label: string
  account_name: string | null
  account_number: string | null
  qris_image_url: string | null
  logo_url: string | null
  instructions: string | null
  is_active: boolean
  sort_order: number
}

export interface NotificationSettings {
  id: string
  store_id: string
  telegram_enabled: boolean
  telegram_bot_token: string | null
  telegram_chat_id: string | null
  notify_new_order: boolean
  notify_payment_success: boolean
  notify_order_cancelled: boolean
  notify_order_completed: boolean
  notify_low_stock: boolean
  notify_low_stock_threshold: number
  email_enabled: boolean
  email_address: string | null
  wame_enabled: boolean
  wame_phone: string | null
  sound_enabled?: boolean
  digital_invoice_wa_enabled?: boolean
  fonnte_enabled?: boolean
  fonnte_token?: string | null
  fonnte_target?: string | null
}

export interface ShippingMethod {
  id: string
  store_id: string
  name: string
  type: 'flat' | 'free' | 'pickup' | 'custom' | 'dynamic'
  flat_rate: number
  description: string | null
  estimated_days: string | null
  is_active: boolean
  sort_order: number
}

export interface Category {
  id: string
  store_id: string
  name: string
  description: string | null
  image_url: string | null
  sort_order: number
  is_active: boolean
}

export interface Banner {
  id: string
  store_id: string
  image_url: string
  title: string | null
  subtitle: string | null
  link_url: string | null
  sort_order: number
  is_active: boolean
  created_at?: string
}

export interface Discount {
  id: string
  store_id: string
  code: string
  type: 'percent' | 'fixed'
  value: number
  min_purchase: number
  max_uses: number | null
  uses_count: number
  is_active: boolean
  expires_at: string | null
}

export interface Customer {
  id: string
  store_id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  notes: string | null
  total_orders: number
  total_spent: number
  created_at: string
}

export interface Notification {
  id: string
  store_id: string
  title: string
  message: string | null
  type: 'info' | 'success' | 'warning' | 'error'
  is_read: boolean
  link: string | null
  created_at: string
}

// ─── DB schema helper ──────────────────────────────────────────────────────────

export interface Database {
  public: {
    Tables: {
      stores: { Row: Store; Insert: Omit<Store, 'id' | 'created_at'>; Update: Partial<Omit<Store, 'id' | 'created_at' | 'user_id'>> }
      products: { Row: Product; Insert: Omit<Product, 'id' | 'created_at'>; Update: Partial<Omit<Product, 'id' | 'created_at'>> }
      orders: { Row: Order; Insert: Omit<Order, 'id' | 'created_at' | 'order_items'>; Update: Partial<Omit<Order, 'id' | 'created_at'>> }
      order_items: { Row: OrderItem; Insert: Omit<OrderItem, 'id'>; Update: Partial<Omit<OrderItem, 'id'>> }
      payment_methods: { Row: PaymentMethod; Insert: Omit<PaymentMethod, 'id'>; Update: Partial<Omit<PaymentMethod, 'id'>> }
      notification_settings: { Row: NotificationSettings; Insert: Omit<NotificationSettings, 'id'>; Update: Partial<Omit<NotificationSettings, 'id'>> }
      shipping_methods: { Row: ShippingMethod; Insert: Omit<ShippingMethod, 'id'>; Update: Partial<Omit<ShippingMethod, 'id'>> }
      categories: { Row: Category; Insert: Omit<Category, 'id'>; Update: Partial<Omit<Category, 'id'>> }
      store_banners: { Row: Banner; Insert: Omit<Banner, 'id' | 'created_at'>; Update: Partial<Omit<Banner, 'id' | 'created_at'>> }
      discounts: { Row: Discount; Insert: Omit<Discount, 'id'>; Update: Partial<Omit<Discount, 'id'>> }
      customers: { Row: Customer; Insert: Omit<Customer, 'id' | 'created_at'>; Update: Partial<Omit<Customer, 'id' | 'created_at'>> }
      notifications: { Row: Notification; Insert: Omit<Notification, 'id' | 'created_at'>; Update: Partial<Omit<Notification, 'id' | 'created_at'>> }
    }
  }
}
