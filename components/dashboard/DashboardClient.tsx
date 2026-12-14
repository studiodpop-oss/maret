'use client'
import { getStoreUrl } from '@/lib/constants'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DuoIcon from '@/components/ui/DuoIcon'
import { fmtCompact } from '@/lib/utils'

export default function DashboardClient({ store, stats, recentOrders, user }: any) {
  const primaryColor = store?.primary_color || '#16A34A'
  const userName = user?.name || user?.email?.split('@')[0] || 'Seller'

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 4px', color: '#1A1916', display: 'flex', alignItems: 'center', gap: 8 }}>
          Selamat datang kembali <DuoIcon name="Hand" color={primaryColor} size={22} />
        </h1>
        <p style={{ fontSize: 13, color: '#A3A098', margin: 0 }}>
          Ringkasan bisnis {store?.name} hari ini.
        </p>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          {
            label: 'REVENUE HARI INI',
            value: stats?.revenueToday || 0,
            isCurrency: true,
            sub: `${stats?.ordersToday || 0} pesanan hari ini`,
            color: primaryColor,
          },
          {
            label: 'TOTAL PESANAN',
            value: stats?.totalOrders || 0,
            sub: 'semua transaksi',
            color: '#1D4ED8',
          },
          {
            label: 'PESANAN PENDING',
            value: stats?.pendingOrders || 0,
            sub: 'perlu konfirmasi',
            color: '#D97706',
          },
          {
            label: 'PRODUK AKTIF',
            value: stats?.activeProducts || 0,
            sub: `dari ${stats?.totalProducts || 0} total`,
            color: '#7C3AED',
          },
        ].map(stat => (
          <div key={stat.label} style={{
            background: '#fff',
            borderRadius: 16,
            padding: '16px 18px',
            border: '1px solid #EEEDE9',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minHeight: 110,
          }}>
            <p style={{
              fontSize: 10, fontWeight: 600, color: '#A3A098',
              letterSpacing: '0.06em', margin: '0 0 6px',
            }}>
              {stat.label}
            </p>
            <p className="text-xl md:text-2xl lg:text-[26px] font-extrabold leading-none mb-1 truncate" style={{ color: stat.color }}>
              {stat.isCurrency ? fmtCompact(Number(stat.value)) : stat.value}
            </p>
            <p className="text-[10px] md:text-xs text-[#A3A098] truncate" style={{ margin: 0 }}>
              {stat.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Aksi Cepat */}
      <div className="mb-6">
        <h2 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 12px', color: '#1A1916' }}>
          Aksi Cepat
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              href: '/pos',
              icon: 'Monitor',
              label: 'Buka Kasir POS',
              sub: 'Mulai transaksi offline',
            },
            {
              href: '/products',
              icon: 'Package',
              label: 'Tambah Produk',
              sub: 'Daftarkan produk baru',
            },
            {
              href: '/orders',
              icon: 'ClipboardList',
              label: 'Lihat Pesanan',
              sub: 'Pantau semua order',
            },
            {
              href: getStoreUrl(store?.subdomain),
              icon: 'Globe',
              label: 'Toko Online',
              sub: 'Preview website kamu',
              external: true,
            },
          ].map(action => (
            action.external ? (
              <a key={action.label}
                href={action.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: '#fff',
                  borderRadius: 16,
                  padding: '20px 22px',
                  border: '1px solid #EEEDE9',
                  textDecoration: 'none',
                  display: 'block',
                  transition: 'all 0.15s',
                  cursor: 'pointer',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.border = `1px solid ${primaryColor}40`
                  e.currentTarget.style.boxShadow = `0 4px 12px ${primaryColor}15`
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.border = '1px solid #EEEDE9'
                  e.currentTarget.style.boxShadow = 'none'
                }}
              >
                <div style={{ marginBottom: 12 }}>
                  <DuoIcon name={action.icon as any} size={28} color={primaryColor} />
                </div>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#1A1916', margin: '0 0 2px' }}>
                  {action.label}
                </p>
                <p style={{ fontSize: 11, color: '#A3A098', margin: 0 }}>{action.sub}</p>
              </a>
            ) : (
              <Link key={action.label}
                href={action.href}
                style={{
                  background: '#fff',
                  borderRadius: 16,
                  padding: '20px 22px',
                  border: '1px solid #EEEDE9',
                  textDecoration: 'none',
                  display: 'block',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.border = `1px solid ${primaryColor}40`
                  e.currentTarget.style.boxShadow = `0 4px 12px ${primaryColor}15`
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.border = '1px solid #EEEDE9'
                  e.currentTarget.style.boxShadow = 'none'
                }}
              >
                <div style={{ marginBottom: 12 }}>
                  <DuoIcon name={action.icon as any} size={28} color={primaryColor} />
                </div>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#1A1916', margin: '0 0 2px' }}>
                  {action.label}
                </p>
                <p style={{ fontSize: 11, color: '#A3A098', margin: 0 }}>{action.sub}</p>
              </Link>
            )
          ))}
        </div>
      </div>

      {/* Pesanan Terbaru */}
      <div style={{
        background: '#fff',
        borderRadius: 16,
        border: '1px solid #EEEDE9',
        overflow: 'hidden',
      }}>
        {/* Header tabel */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '16px 20px',
          borderBottom: '1px solid #F0EFEC',
        }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#1A1916' }}>
            Pesanan Terbaru
          </h3>
          <Link href="/orders" style={{
            fontSize: 12, color: primaryColor,
            textDecoration: 'none', fontWeight: 500,
          }}>
            Lihat semua
          </Link>
        </div>

        {/* Table Container for Responsiveness (Desktop) */}
        <div className="hidden md:block overflow-x-auto scrollbar-hide">
          <div style={{ minWidth: 600 }}>
            {/* Header kolom */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '80px 100px 1fr 100px 110px',
              padding: '10px 20px',
              background: '#FAFAF9',
              borderBottom: '1px solid #F0EFEC',
              gap: 12,
            }}>
              {['ID', 'WAKTU', 'PRODUK', 'SUMBER', 'STATUS'].map(h => (
                <span key={h} style={{
                  fontSize: 10, fontWeight: 600,
                  color: '#A3A098', letterSpacing: '0.05em',
                }}>
                  {h}
                </span>
              ))}
            </div>

            {/* Baris pesanan */}
            {recentOrders?.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <p style={{ fontSize: 13, color: '#A3A098', margin: 0 }}>
                  Belum ada pesanan
                </p>
              </div>
            ) : recentOrders?.slice(0, 6).map((order: any, i: number) => {
              const source = order.source?.toUpperCase() || 'ONLINE'
              const status = order.status || 'pending'
              
              const statusCfg: Record<string, any> = {
                pending:   { label: 'MENUNGGU',  bg: '#FFFBEB', color: '#B45309' },
                confirmed: { label: 'DIKONFIRMASI', bg: '#EFF6FF', color: '#1D4ED8' },
                completed: { label: 'SELESAI',   bg: '#F0FDF4', color: '#16A34A' },
                cancelled: { label: 'DIBATALKAN', bg: '#FFF1F2', color: '#BE123C' },
              }
              const cfg = statusCfg[status] || statusCfg.pending

              return (
                <div key={order.id} style={{
                  display: 'grid',
                  gridTemplateColumns: '80px 100px 1fr 100px 110px',
                  padding: '12px 20px',
                  gap: 12,
                  borderBottom: i < Math.min(recentOrders.length, 6) - 1 ? '1px solid #F5F4F1' : 'none',
                  alignItems: 'center',
                }}>
                  {/* ID */}
                  <span style={{
                    fontSize: 12, fontWeight: 700,
                    color: '#1A1916', fontFamily: 'monospace',
                  }}>
                    #{order.id.slice(0, 8).toUpperCase()}
                  </span>

                  {/* Waktu */}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 12, color: '#1A1916', margin: 0, fontWeight: 500 }}>
                      {new Date(order.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric', month: 'short'
                      })}
                    </p>
                    <p style={{ fontSize: 11, color: '#A3A098', margin: 0 }}>
                      {new Date(order.created_at).toLocaleTimeString('id-ID', {
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                  </div>

                  {/* Produk & Total (Merged for space) */}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, margin: '0 0 1px', color: '#1A1916', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {order?.order_items?.[0] ? order.order_items[0].product_name : 'Transaksi'}
                      {(order?.order_items?.length || 0) > 1 && <span style={{ color: '#A3A098', fontWeight: 500 }}> +{order.order_items!.length - 1} lainnya</span>}
                    </p>
                    <p style={{ fontSize: 12, fontWeight: 600, margin: 0, color: primaryColor }}>
                      Rp {Number(order.total).toLocaleString('id-ID')}
                    </p>
                  </div>

                  {/* Sumber */}
                  <span style={{
                    fontSize: 10, fontWeight: 700,
                    color: source === 'POS' ? '#7C3AED' : '#16A34A',
                    background: source === 'POS' ? '#F5F3FF' : '#F0FDF4',
                    padding: '2px 8px', borderRadius: 4,
                    display: 'inline-block',
                    width: 'fit-content'
                  }}>
                    {source}
                  </span>

                  {/* Status */}
                  <span style={{
                    fontSize: 10, fontWeight: 700,
                    padding: '3px 8px', borderRadius: 4,
                    display: 'inline-block',
                    background: cfg.bg,
                    color: cfg.color,
                    width: 'fit-content'
                  }}>
                    {cfg.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Mobile Card View Container */}
        <div className="block md:hidden bg-[#FAFAF9] p-4 space-y-4">
          {recentOrders?.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <p style={{ fontSize: 13, color: '#A3A098', margin: 0 }}>Belum ada pesanan</p>
            </div>
          ) : recentOrders?.slice(0, 6).map((order: any) => {
            const source = order.source?.toUpperCase() || 'ONLINE'
            const status = order.status || 'pending'
            
            const statusCfg: Record<string, any> = {
              pending:   { label: 'MENUNGGU',  bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
              confirmed: { label: 'DIKONFIRMASI', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
              completed: { label: 'SELESAI',   bg: '#F0FDF4', color: '#16A34A', border: '#BBF7D0' },
              cancelled: { label: 'DIBATALKAN', bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
            }
            const cfg = statusCfg[status] || statusCfg.pending

            return (
              <div key={order.id} style={{ 
                background: '#fff', borderRadius: 16, border: '1px solid #EEEDE9', padding: 16,
                display: 'flex', flexDirection: 'column', gap: 14, position: 'relative'
              }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 600, color: '#A3A098', margin: '0 0 2px', fontFamily: 'monospace' }}>
                      #{order.id.slice(0,8).toUpperCase()}
                    </p>
                    <p style={{ fontSize: 12, fontWeight: 600, color: '#1A1916', margin: 0 }}>
                      {new Date(order.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })},{' '}
                      {new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{
                      fontSize: 9, fontWeight: 800, padding: '3px 6px', borderRadius: 4,
                      background: source === 'POS' ? '#F5F3FF' : '#F0FDF4',
                      color: source === 'POS' ? '#7C3AED' : '#16A34A',
                    }}>
                      {source}
                    </span>
                    <span style={{
                      fontSize: 9, fontWeight: 800, padding: '3px 6px', borderRadius: 4,
                      background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border || '#E8E6E1'}`
                    }}>
                      {cfg.label}
                    </span>
                  </div>
                </div>

                {/* Customer Info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', border: '1px solid #EEEDE9', borderRadius: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#1A1916', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {order.customer_name || 'Pelanggan Walk-in'}
                    </p>
                    <p style={{ fontSize: 11, color: '#A3A098', margin: 0, fontWeight: 600 }}>
                      {order.customer_phone || (source === 'POS' ? 'Kasir' : 'No Phone')}
                    </p>
                  </div>
                </div>

                {/* Total */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#1A1916', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {order?.order_items?.[0] ? order.order_items[0].product_name : 'Transaksi'}
                      {(order?.order_items?.length || 0) > 1 && <span style={{ color: '#A3A098', fontWeight: 500 }}> +{order.order_items!.length - 1} lainnya</span>}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <p style={{ fontSize: 10, color: '#A3A098', margin: '0 0 2px', fontWeight: 600 }}>TOTAL BAYAR</p>
                    <p style={{ fontSize: 16, fontWeight: 800, color: primaryColor, margin: 0 }}>
                      Rp {Number(order.total).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                {/* Action Link */}
                <Link href="/orders" style={{
                  padding: '10px', borderRadius: 10, background: '#F5F4F1', 
                  color: '#1A1916', fontSize: 12, fontWeight: 700, 
                  textAlign: 'center', textDecoration: 'none', display: 'block', marginTop: 4
                }}>
                  Detail Pesanan
                </Link>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
