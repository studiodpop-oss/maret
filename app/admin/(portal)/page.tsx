import { db } from '@/lib/db'
import { getStoreLabel, getStoreUrl } from '@/lib/constants'
import { 
  Store, 
  TrendingUp, 
  ShoppingBag, 
  ArrowUpRight, 
  Clock, 
  CheckCircle2, 
  Activity,
  Zap
} from 'lucide-react'

export default async function AdminOverviewPage() {

  // Stats
  const [
    { rows: totalRows },
    { rows: trialRows },
    { rows: starterRows },
    { rows: proRows },
    { rows: todayOrderRows },
    { rows: waTodayRows },
  ] = await Promise.all([
    db.query('SELECT COUNT(*) FROM public.stores'),
    db.query('SELECT COUNT(*) FROM public.stores WHERE plan = $1', ['trial']),
    db.query('SELECT COUNT(*) FROM public.stores WHERE plan = $1', ['starter']),
    db.query('SELECT COUNT(*) FROM public.stores WHERE plan = $1', ['pro']),
    db.query('SELECT COUNT(*) FROM public.orders WHERE created_at >= CURRENT_DATE'),
    db.query("SELECT COUNT(*) FROM public.orders WHERE source = 'ONLINE' AND created_at >= CURRENT_DATE"),
  ])

  const totalStores = parseInt(totalRows[0].count)
  const trialStores = parseInt(trialRows[0].count)
  const starterStores = parseInt(starterRows[0].count)
  const proStores = parseInt(proRows[0].count)
  const todayOrders = parseInt(todayOrderRows[0].count)
  const onlineToday = parseInt(waTodayRows[0].count)
  const proShare = totalStores > 0 ? Math.round((proStores / totalStores) * 100) : 0

  const stats = [
    { label: 'Total Merchant', value: totalStores || 0, icon: Store, color: '#1A0F08', trend: 'Semua' },
    { label: 'Paket Starter', value: starterStores || 0, icon: Activity, color: '#C4622A', trend: 'Aktif' },
    { label: 'Paket Pro', value: proStores || 0, icon: Zap, iconColor: '#EAB308', color: '#1A0F08', trend: 'Premium' },
    { label: 'Order Hari Ini', value: todayOrders || 0, icon: ShoppingBag, color: '#1D4ED8', trend: 'Live' },
    { label: 'Mode Trial', value: trialStores || 0, icon: Clock, color: '#8A7060', trend: 'Onboarding' },
    { label: 'Order Online Hari Ini', value: onlineToday || 0, icon: CheckCircle2, color: '#16A34A', trend: 'Web' },
  ]

  return (
    <div style={{ padding: '40px' }}>
      <div style={{ marginBottom: '40px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#C4622A', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px' }}>
            Ringkasan Analitik
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#1A0F08', letterSpacing: '-0.03em', margin: 0 }}>
            Performa Platform
          </h1>
        </div>
        <div style={{ 
          padding: '8px 16px', background: '#fff', border: '1px solid #F5EBE0', 
          borderRadius: '12px', fontSize: '13px', fontWeight: 600, color: '#8A7060',
          display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
        }}>
          <Clock size={16} />
          {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {/* Stats grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '24px', marginBottom: '48px',
      }}>
        {stats.map((s) => (
          <div key={s.label} style={{
            background: '#fff', borderRadius: '24px',
            padding: '24px',
            border: '1px solid #F5EBE0',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.04)',
            transition: 'transform 0.2s, box-shadow 0.2s',
            cursor: 'default',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
              <div style={{ 
                width: '44px', height: '44px', borderRadius: '14px', 
                background: `${s.iconColor || s.color}10`, 
                display: 'flex', alignItems: 'center', justifyContent: 'center' 
              }}>
                <s.icon size={22} color={s.iconColor || s.color} strokeWidth={2.5} />
              </div>
              <div style={{ 
                fontSize: '10px', fontWeight: 800, padding: '2px 8px', 
                borderRadius: '8px', background: '#FDFCFB', border: '1px solid #F5EBE0',
                color: '#8A7060', display: 'flex', alignItems: 'center', gap: '4px'
              }}>
                {s.trend}
              </div>
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#8A7060', marginBottom: '4px' }}>
              {s.label}
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#1A0F08', letterSpacing: '-0.02em' }}>
              {s.value.toLocaleString('id-ID')}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '32px' }}>
        <RecentStores />
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ 
            background: 'linear-gradient(135deg, #1A0F08 0%, #3D1F0D 100%)', 
            borderRadius: '24px', padding: '24px', color: '#fff',
            boxShadow: '0 20px 40px rgba(61, 31, 13, 0.15)',
            position: 'relative', overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '40%', height: '40%', background: 'rgba(255,255,255,0.05)', borderRadius: '50%' }} />
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 12px', opacity: 0.9 }}>Toko Paket Pro</h3>
            <div style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 4px' }}>{proShare}%</div>
            <div style={{ fontSize: '12px', opacity: 0.6, fontWeight: 500 }}>{proStores} dari {totalStores} toko memakai paket Pro</div>
            <a href="/admin/stores" style={{ 
              display: 'block', textAlign: 'center', textDecoration: 'none',
              marginTop: '20px', width: '100%', padding: '12px', borderRadius: '14px',
              background: '#fff', border: 'none', color: '#1A0F08', fontSize: '13px', fontWeight: 700,
              cursor: 'pointer', boxSizing: 'border-box'
            }}>
              Lihat Semua Toko
            </a>
          </div>
          
          <div style={{ 
            background: '#fff', borderRadius: '24px', padding: '24px',
            border: '1px solid #F5EBE0', boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
          }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1A0F08', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <TrendingUp size={16} color="#C4622A" />
              Status Platform
            </h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {[
                { label: 'PostgreSQL', status: 'Terhubung', color: '#16A34A' },
                { label: 'WA Gateway', status: 'Tidak tersedia (open-source)', color: '#A3A098' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: '#8A7060', fontWeight: 500 }}>{item.label}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: item.color }} />
                    <span style={{ fontSize: '12px', fontWeight: 700, color: item.color }}>{item.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

async function RecentStores() {
  const { rows: stores } = await db.query(
    'SELECT name, subdomain, plan, status, created_at FROM public.stores ORDER BY created_at DESC LIMIT 6'
  )

  return (
    <div style={{
      background: '#fff', borderRadius: '24px',
      border: '1px solid #F5EBE0', overflow: 'hidden',
      boxShadow: '0 8px 30px -4px rgba(0,0,0,0.04)',
    }}>
      <div style={{ padding: '24px 32px', borderBottom: '1px solid #F5EBE0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '16px', fontWeight: 700, color: '#1A0F08' }}>
          Toko Terbaru
        </div>
        <button style={{ fontSize: '12px', fontWeight: 700, color: '#C4622A', background: 'none', border: 'none', cursor: 'pointer' }}>
          Lihat Semua <ArrowUpRight size={14} />
        </button>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
        <thead>
          <tr style={{ background: '#FDFCFB', borderBottom: '1px solid #F5EBE0' }}>
            {['Identitas Brand', 'Berlangganan', 'Status', 'Tanggal'].map(h => (
              <th key={h} style={{ 
                padding: '12px 32px', textAlign: 'left', 
                fontSize: '11px', fontWeight: 700, color: '#B4A898',
                textTransform: 'uppercase', letterSpacing: '0.05em'
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(stores || []).map((s: any) => (
            <tr key={s.subdomain} style={{ borderBottom: '1px solid #FDFCFB' }}>
              <td style={{ padding: '16px 32px' }}>
                <div style={{ fontWeight: 600, color: '#1A0F08' }}>{s.name}</div>
                <div style={{ color: '#8A7060', fontSize: '12px' }}>{getStoreLabel(s.subdomain || '')}</div>
              </td>
              <td style={{ padding: '16px 32px' }}>
                <span style={{
                  fontSize: '10px', fontWeight: 800, padding: '4px 10px',
                  borderRadius: '12px',
                  background: s.plan === 'pro' ? '#FDF4FF' : s.plan === 'starter' ? '#F5EBE0' : '#F8F9FA',
                  color: s.plan === 'pro' ? '#A21CAF' : s.plan === 'starter' ? '#C4622A' : '#8A7060',
                  boxShadow: s.plan === 'pro' ? 'inset 0 0 0 1px #F0ABFC' : 'inset 0 0 0 1px #F5EBE0',
                }}>
                  {(s.plan || 'trial').toUpperCase()}
                </span>
              </td>
              <td style={{ padding: '16px 32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: s.status === 'active' ? '#16A34A' : '#DC2626' }} />
                  <span style={{ fontSize: '13px', fontWeight: 600, color: s.status === 'active' ? '#16A34A' : '#DC2626' }}>{s.status === 'active' ? 'Live' : 'Off'}</span>
                </div>
              </td>
              <td style={{ padding: '16px 32px', color: '#B4A898', fontSize: '12px' }}>
                {new Date(s.created_at).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
