'use client'
import { getStoreLabel, SUBDOMAIN_SUFFIX } from '@/lib/constants'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { BRAND_PALETTE, slugify, contrastColor } from '@/lib/utils'
import DuoIcon from '@/components/ui/DuoIcon'

const STEPS = ['Pilih Paket', 'Nama Toko', 'Brand & Warna', 'Selesai']

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [plans, setPlans] = useState<any[]>([])
  const [form, setForm] = useState({
    name: '', subdomain: '', description: '', primary_color: '#3D1F0D', plan: 'trial'
  })

  const up = (k: string, v: string) => {
    setForm(f => {
      const newForm = { ...f, [k]: v }
      localStorage.setItem('maret_onboarding_form', JSON.stringify(newForm))
      return newForm
    })
  }
  const onColor = contrastColor(form.primary_color)

  useEffect(() => {
    let mounted = true
    async function checkUser() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' })
        if (!res.ok) throw new Error('Failed to fetch auth')
        const { user, isAdmin, hasStore, isStaff } = await res.json()
        
        if (!mounted) return

        if (!user) { router.push('/login'); return }
        if (isAdmin) { router.push('/admin'); return }
        if (hasStore || isStaff) { 
          console.log('[Onboarding] User has store/staff, redirecting to dashboard')
          router.push('/dashboard')
          return 
        }

        // Load from localStorage
        const saved = localStorage.getItem('maret_onboarding_form')
        if (saved) {
          try {
            const parsed = JSON.parse(saved)
            setForm(f => ({ ...f, ...parsed }))
          } catch (e) {
            console.error('Failed to parse saved form', e)
          }
        }

        // Fetch plans
        const pres = await fetch('/api/plans')
        if (pres.ok) {
          const plansData = await pres.json()
          if (mounted) setPlans(plansData)
        }
      } catch (err) {
        console.error('Onboarding check error:', err)
      }
    }
    checkUser()
    return () => { mounted = false }
  }, [router])

  async function handleFinish() {
    setError('')
    setLoading(true)
    const subdomain = form.subdomain || slugify(form.name)
    const res = await fetch('/api/stores', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name,
        subdomain,
        description: form.description || null,
        primary_color: form.primary_color,
        plan: form.plan,
      })
    })
    
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || 'Gagal membuat toko')
      setLoading(false)
      return
    }

    // Clear saved form
    localStorage.removeItem('maret_onboarding_form')
    
    // Redirect with subdomain param if on localhost
    const isLocal = window.location.hostname === 'localhost'
    const target = isLocal ? `/dashboard?subdomain=${subdomain}` : '/dashboard'
    
    router.push(target)
    router.refresh()
  }

  const next = () => {
    setError('')
    if (step < STEPS.length - 1) setStep(s => s + 1)
    else handleFinish()
  }

  const prev = () => {
    if (step > 0) setStep(s => s - 1)
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6"
      style={{ background: 'linear-gradient(135deg, #FAFAF9 0%, #EFF6FF 100%)' }}>
      <div className="w-full max-w-lg fade-in">
        {/* Step indicators */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300"
                style={{ background: i <= step ? form.primary_color : '#E8E6E1', color: i <= step ? onColor : '#A3A098' }}>
                {i < step ? <DuoIcon name="Check" size={14} color={onColor} /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className="w-10 h-0.5 rounded transition-all duration-300"
                  style={{ background: i < step ? form.primary_color : '#E8E6E1' }} />
              )}
            </div>
          ))}
        </div>

        <div className="card p-8">
          <div className="text-center mb-7">
            <h2 className="text-xl font-display font-bold mb-1">
              {['Buat Toko Kamu', 'Atur Tampilan Brand', 'Toko Siap!'][step]}
            </h2>
            <p className="text-sm text-[#6B6860]">
              {['Isi info dasar tokomu', 'Pilih warna utama brandmu', 'Website tokomu otomatis dibuat'][step]}
            </p>
          </div>

          {/* Step 0: Plan Selection */}
          {step === 0 && (
            <div className="space-y-4 fade-in">
              <div className="grid grid-cols-1 gap-4">
                {plans.length > 0 ? plans.map(p => (
                  <button key={p.id} onClick={() => up('plan', p.name)}
                    className="flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all duration-200 hover:border-[#3D1F0D]"
                    style={{ 
                      background: form.plan === p.name ? '#3D1F0D' : '#fff',
                      borderColor: form.plan === p.name ? '#3D1F0D' : '#E8E6E1',
                      boxShadow: form.plan === p.name ? '0 10px 25px -5px rgba(61,31,13,0.3)' : 'none'
                    }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: form.plan === p.name ? 'rgba(255,255,255,0.1)' : '#F5F4F1' }}>
                      <DuoIcon 
                        name={p.name === 'trial' ? 'Leaf' : p.name === 'starter' ? 'Rocket' : 'Gem'} 
                        size={20} 
                        color={form.plan === p.name ? '#fff' : '#3D1F0D'} 
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <p className="font-bold text-base" style={{ color: form.plan === p.name ? '#fff' : '#1A1916' }}>
                          {p.display_name}
                        </p>
                        <p className="font-bold text-sm" style={{ color: form.plan === p.name ? '#C4622A' : '#C4622A' }}>
                          {p.price === 0 ? 'GRATIS' : `Rp ${p.price.toLocaleString()}/bln`}
                        </p>
                      </div>
                      <p className="text-xs leading-relaxed mb-3" style={{ color: form.plan === p.name ? 'rgba(255,255,255,0.6)' : '#6B6860' }}>
                        {p.features?.join(', ') || 'Fitur standar maret.in'}
                      </p>
                      {form.plan === p.name && (
                        <div className="flex items-center gap-2 text-[10px] font-bold text-white uppercase tracking-widest">
                          <DuoIcon name="CheckCircle" size={14} color="#4ADE80" /> Terpilih
                        </div>
                      )}
                    </div>
                  </button>
                )) : (
                   <div className="animate-pulse space-y-3">
                     {[1,2,3].map(i => <div key={i} className="h-24 bg-[#F5F4F1] rounded-2xl" />)}
                   </div>
                )}
              </div>
            </div>
          )}

          {/* Step 1: Store Info (Previously Step 0) */}
          {step === 1 && (
            <div className="space-y-4 fade-in">
              <div>
                <label className="label">Nama Toko *</label>
                <input className="input" value={form.name}
                  onChange={e => { up('name', e.target.value); if(!form.subdomain) up('subdomain', slugify(e.target.value)) }}
                  placeholder="Contoh: Kopi Nusantara" autoFocus />
              </div>
              <div>
                <label className="label">Deskripsi Singkat</label>
                <textarea className="input resize-none" rows={3} value={form.description}
                  onChange={e => up('description', e.target.value)}
                  placeholder="Ceritakan tokomu..." />
              </div>
              <div>
                <label className="label">Subdomain Toko</label>
                <div className="flex">
                  <input className="input rounded-r-none border-r-0" value={form.subdomain}
                    onChange={e => up('subdomain', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="kopinusantara" />
                  <span className="flex items-center px-4 bg-[#F5F4F1] border border-[#E8E6E1] rounded-r-xl text-sm text-[#6B6860] whitespace-nowrap">
                    {SUBDOMAIN_SUFFIX}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Brand (Previously Step 1) */}
          {step === 2 && (
            <div className="space-y-5 fade-in">
              <div>
                <label className="label">Warna Utama Brand</label>
                <div className="flex gap-2.5 flex-wrap mt-2">
                  {BRAND_PALETTE.map(c => (
                    <button key={c} onClick={() => up('primary_color', c)}
                      className="w-9 h-9 rounded-lg border-2 transition-all duration-150 hover:scale-110"
                      style={{ background: c, borderColor: form.primary_color === c ? '#1A1916' : 'transparent' }} />
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Atau custom HEX</label>
                <div className="flex gap-3 items-center">
                  <input type="color" value={form.primary_color}
                    onChange={e => up('primary_color', e.target.value)}
                    className="w-11 h-11 rounded-xl p-1 border border-[#E8E6E1] cursor-pointer" />
                  <input className="input" value={form.primary_color}
                    onChange={e => up('primary_color', e.target.value)} />
                </div>
              </div>
              {/* Preview */}
              <div className="rounded-xl p-4 border" style={{ background: form.primary_color + '12', borderColor: form.primary_color + '30' }}>
                <p className="text-xs font-bold text-[#A3A098] mb-3 uppercase tracking-wide">Preview Brand</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: form.primary_color }}>
                    <DuoIcon name="Zap" size={20} color={onColor} />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{form.name || 'Nama Toko'}</p>
                    <p className="text-xs font-semibold" style={{ color: form.primary_color }}>
                      {getStoreLabel(form.subdomain || 'subdomain')}
                    </p>
                  </div>
                  <button className="ml-auto px-4 py-1.5 rounded-lg text-xs font-bold"
                    style={{ background: form.primary_color, color: onColor }}>
                    Beli Sekarang
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Success (Previously Step 2) */}
          {step === 3 && (
            <div className="fade-in space-y-2">
              <div className="bg-[#4ADE8015] border border-[#4ADE8030] rounded-2xl p-4 mb-4 flex items-center gap-3">
                <DuoIcon name="ShieldCheck" size={24} color="#16A34A" />
                <div>
                  <p className="text-xs font-bold text-[#16A34A] uppercase tracking-widest">Akun Terverifikasi</p>
                  <p className="text-sm font-bold">Paket {plans.find(p => p.name === form.plan)?.display_name || 'Trial'} Aktif</p>
                </div>
              </div>
              {[
                { icon: 'Globe', text: `Website: ${getStoreLabel(form.subdomain || slugify(form.name))}` },
                { icon: 'Monitor', text: 'Kasir POS siap digunakan' },
                { icon: 'Package', text: 'Manajemen produk & stok' },
                { icon: 'BarChart3', text: 'Pantau semua pesanan realtime' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: '#F5F4F1' }}>
                  <DuoIcon name={item.icon as any} size={18} color="#6B6860" />
                  <span className="text-sm text-[#6B6860]">{item.text}</span>
                  <DuoIcon name="Check" size={14} color="#16A34A" className="ml-auto" />
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mt-4">
              {error}
            </p>
          )}

          <div className="flex gap-3 mt-6">
            {step > 0 && (
              <button onClick={prev} className="flex-1 py-3 border-2 border-[#E8E6E1] rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#F5F4F1] transition-all">
                <DuoIcon name="ArrowLeft" size={18} color="#6B6860" /> Kembali
              </button>
            )}
            <button onClick={() => {
              if (step === 1 && !form.name.trim()) { setError('Nama toko wajib diisi'); return }
              next()
            }} disabled={loading}
              className="flex-[2] py-3 rounded-xl font-bold transition-all disabled:opacity-60"
              style={{ background: form.primary_color, color: onColor }}>
              {loading ? 'Membuat toko...' : 
                <div className="flex items-center justify-center gap-2">
                  {step < STEPS.length - 1 ? 'Lanjut' : 'Masuk ke Dashboard'} <DuoIcon name="ArrowRight" size={18} color={onColor} />
                </div>
              }
            </button>
          </div>
        </div>

        <div className="mt-8 text-center">
          <button onClick={handleLogout} className="text-sm font-bold text-gray-400 hover:text-red-500 transition-all flex items-center justify-center gap-2 mx-auto">
            <DuoIcon name="LogOut" size={16} color="currentColor" /> Logout & Ganti Akun
          </button>
        </div>
      </div>
    </div>
  )
}
