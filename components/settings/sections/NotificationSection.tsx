'use client'
import { useState } from 'react'
import type { Store, NotificationSettings } from '@/types'
import DuoIcon from '@/components/ui/DuoIcon'
import { contrastColor } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'

interface Props {
  store: Store
  toast: ToastFn
  notificationSettings: NotificationSettings | null
}

function Toggle({ checked, onChange, color }: { checked: boolean; onChange: () => void; color: string }) {
  return (
    <button type="button" onClick={onChange} className="toggle flex-shrink-0"
      style={{ background: checked ? color : '#D1CEC7' }}>
      <span className="toggle-thumb" style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}/>
    </button>
  )
}

export default function NotificationSection({ store, toast, notificationSettings: initial }: Props) {
  const [form, setForm] = useState({
    telegram_enabled:            initial?.telegram_enabled            ?? false,
    telegram_bot_token:          initial?.telegram_bot_token          ?? '',
    telegram_chat_id:            initial?.telegram_chat_id            ?? '',
    notify_new_order:            initial?.notify_new_order            ?? true,
    notify_payment_success:      initial?.notify_payment_success      ?? true,
    notify_order_cancelled:      initial?.notify_order_cancelled      ?? true,
    notify_order_completed:      initial?.notify_order_completed      ?? true,
    notify_low_stock:            initial?.notify_low_stock            ?? true,
    notify_low_stock_threshold:  initial?.notify_low_stock_threshold  ?? 5,
    email_enabled:               initial?.email_enabled               ?? false,
    email_address:               initial?.email_address               ?? '',
    wame_enabled:                initial?.wame_enabled                ?? false,
    wame_phone:                  initial?.wame_phone                  ?? '',
    sound_enabled:               initial?.sound_enabled               ?? true,
  })
  const [saving,  setSaving]  = useState(false)
  const [testing, setTesting] = useState(false)
  const [testError, setTestError] = useState('')
  const [testSuccess, setTestSuccess] = useState('')
  const [showTelegramSetup, setShowTelegramSetup] = useState(false)
  const [notifId, setNotifId] = useState(initial?.id ?? null)
  const color   = store.primary_color || '#C4622A'
  const onColor = contrastColor(color)

  const up = (k: string, v: string | boolean | number) => setForm(f => ({ ...f, [k]: v }))
  
  function playTestSound() {
    const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3")
    audio.play().catch(e => {
      console.log('Audio error:', e)
      toast('Gagal memutar suara. Pastikan browser mengijinkan audio.', 'error')
    })
  }
  async function save() {
    setSaving(true)
    const payload = {
      store_id:                   store.id,
      telegram_enabled:           form.telegram_enabled,
      telegram_bot_token:         form.telegram_bot_token  || null,
      telegram_chat_id:           form.telegram_chat_id    || null,
      notify_new_order:           form.notify_new_order,
      notify_payment_success:     form.notify_payment_success,
      notify_order_cancelled:     form.notify_order_cancelled,
      notify_order_completed:     form.notify_order_completed,
      notify_low_stock:           form.notify_low_stock,
      notify_low_stock_threshold: form.notify_low_stock_threshold,
      email_enabled:              form.email_enabled,
      email_address:              form.email_address || null,
      wame_enabled:               form.wame_enabled,
      wame_phone:                 form.wame_phone || null,
      sound_enabled:              form.sound_enabled,
    }
    
    try {
      const res = await fetch('/api/notification-settings', {
        method: 'PATCH',
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setNotifId(data.id)
      toast('Pengaturan notifikasi tersimpan!')
    } catch (error: any) {
      toast('Gagal: ' + error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleTest() {
    const token = form.telegram_bot_token?.trim()
    const chatId = form.telegram_chat_id?.trim()
    if (!token || !chatId) {
      setTestError('Isi Bot Token dan Chat ID dulu')
      return
    }
    setTesting(true); setTestError(''); setTestSuccess('')
    try {
      const res = await fetch('/api/test-telegram', {
        method: 'POST',
        body: JSON.stringify({ bot_token: token, chat_id: chatId })
      })
      const data = await res.json()
      if (data.success) {
        setTestSuccess('Pesan berhasil dikirim! Cek Telegram kamu.')
      } else {
        setTestError(`Gagal: ${data.error || 'Unknown error'}`)
      }
    } catch {
      setTestError('Gagal terhubung ke server')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-6 fade-in pb-20">
      {/* SECTION 0: SUARA NOTIFIKASI */}
      <div className="card p-4 flex items-center justify-between hover:bg-[#FAFAF9] transition-colors border-2" style={{ borderColor: `${color}40` }}>
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
            <DuoIcon name="Volume2" size={20} color={color} />
          </div>
          <div>
            <p className="font-bold text-sm">Suara Notifikasi (Realtime)</p>
            <p className="text-xs text-[#6B6860]">Bunyikan alert "tring" setiap ada pesanan baru masuk ke dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            type="button" 
            onClick={playTestSound}
            className="text-[11px] font-bold px-3 py-1.5 rounded-lg border border-[#E8E6E1] hover:bg-white transition-colors flex items-center gap-1.5"
            style={{ color }}>
            <DuoIcon name="Play" size={12} color={color} />
            Test Suara
          </button>
          <Toggle checked={form.sound_enabled} onChange={() => up('sound_enabled', !form.sound_enabled)} color={color}/>
        </div>
      </div>

      {/* SECTION 1: EVENT NOTIFIKASI */}
      <div className="card overflow-hidden">
        <div className="p-4 bg-[#F5F4F1] border-bottom flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
            <DuoIcon name="BellRing" size={18} color={color} />
          </div>
          <div>
            <h3 className="font-bold text-sm">Event Notifikasi (General)</h3>
            <p className="text-[11px] text-[#6B6860]">Pilih aktivitas apa saja yang ingin Anda pantau</p>
          </div>
        </div>
        <div className="p-0 divide-y divide-[#E8E6E1]">
          {/* New Order */}
          <div className="p-4 flex items-center justify-between hover:bg-[#FAFAF9] transition-colors">
            <div>
              <p className="font-semibold text-sm">Pesanan Baru</p>
              <p className="text-xs text-[#6B6860]">Notifikasi saat pelanggan membuat pesanan baru dari website</p>
            </div>
            <Toggle checked={form.notify_new_order} onChange={() => up('notify_new_order', !form.notify_new_order)} color={color}/>
          </div>
          {/* Payment Success */}
          <div className="p-4 flex items-center justify-between hover:bg-[#FAFAF9] transition-colors">
            <div>
              <p className="font-semibold text-sm">Pembayaran Berhasil</p>
              <p className="text-xs text-[#6B6860]">Notifikasi saat status pembayaran pesanan berubah menjadi Lunas</p>
            </div>
            <Toggle checked={form.notify_payment_success} onChange={() => up('notify_payment_success', !form.notify_payment_success)} color={color}/>
          </div>
          {/* Order Completed */}
          <div className="p-4 flex items-center justify-between hover:bg-[#FAFAF9] transition-colors">
            <div>
              <p className="font-semibold text-sm">Pesanan Selesai</p>
              <p className="text-xs text-[#6B6860]">Notifikasi saat pesanan telah diselesaikan oleh admin atau sistem</p>
            </div>
            <Toggle checked={form.notify_order_completed} onChange={() => up('notify_order_completed', !form.notify_order_completed)} color={color}/>
          </div>
          {/* Order Cancelled */}
          <div className="p-4 flex items-center justify-between hover:bg-[#FAFAF9] transition-colors">
            <div>
              <p className="font-semibold text-sm">Pesanan Dibatalkan</p>
              <p className="text-xs text-[#6B6860]">Notifikasi saat pesanan dibatalkan (kadaluarsa atau manual)</p>
            </div>
            <Toggle checked={form.notify_order_cancelled} onChange={() => up('notify_order_cancelled', !form.notify_order_cancelled)} color={color}/>
          </div>
          {/* Low Stock */}
          <div className="p-4 flex items-start justify-between gap-4 hover:bg-[#FAFAF9] transition-colors">
            <div className="flex-1">
              <p className="font-semibold text-sm">Stok Menipis</p>
              <p className="text-xs text-[#6B6860] mb-3">Notifikasi saat stok produk berada di bawah batas tertentu</p>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[#6B6860] uppercase tracking-wider">Batas Stok:</span>
                <div className="flex items-center">
                  <button onClick={() => up('notify_low_stock_threshold', Math.max(1, form.notify_low_stock_threshold - 1))}
                    className="w-8 h-8 flex items-center justify-center border border-[#E8E6E1] rounded-l-lg hover:bg-white">-</button>
                  <input type="number" className="w-12 h-8 text-center text-sm border-y border-[#E8E6E1] focus:outline-none" 
                    value={form.notify_low_stock_threshold} readOnly />
                  <button onClick={() => up('notify_low_stock_threshold', form.notify_low_stock_threshold + 1)}
                    className="w-8 h-8 flex items-center justify-center border border-[#E8E6E1] rounded-r-lg hover:bg-white">+</button>
                </div>
              </div>
            </div>
            <Toggle checked={form.notify_low_stock} onChange={() => up('notify_low_stock', !form.notify_low_stock)} color={color}/>
          </div>
        </div>
      </div>

      {/* SECTION 2: SALURAN PENGIRIMAN */}
      <h3 className="font-display font-bold text-sm text-[#8A877F] uppercase tracking-widest mt-8">Saluran Pengiriman</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Telegram Card */}
        <div className="card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#0088CC]/10 flex items-center justify-center">
                <DuoIcon name="Send" size={20} color="#0088CC" />
              </div>
              <Toggle checked={form.telegram_enabled} onChange={() => up('telegram_enabled', !form.telegram_enabled)} color={color}/>
            </div>
            <h4 className="font-bold text-sm mb-1">Telegram Messenger</h4>
            <p className="text-xs text-[#6B6860] mb-4">Terima notifikasi instan langsung ke akun Telegram Anda.</p>
            
            {form.telegram_enabled && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                <div>
                  <label className="text-[10px] font-bold text-[#8A877F] uppercase mb-1 block">Bot Token</label>
                  <input className="input font-mono text-[11px] py-1.5" value={form.telegram_bot_token}
                    onChange={e => up('telegram_bot_token', e.target.value)} placeholder="123456..."/>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#8A877F] uppercase mb-1 block">Chat ID</label>
                  <input className="input font-mono text-[11px] py-1.5" value={form.telegram_chat_id}
                    onChange={e => up('telegram_chat_id', e.target.value)} placeholder="-100123..."/>
                </div>
                <button onClick={() => setShowTelegramSetup(!showTelegramSetup)} 
                  className="text-[11px] font-bold text-[#C4622A] hover:underline flex items-center gap-1">
                  <DuoIcon name="Info" size={12} color="currentColor" />
                  {showTelegramSetup ? 'Sembunyikan Panduan' : 'Lihat Cara Setup'}
                </button>
                
                {showTelegramSetup && (
                  <div className="p-3 bg-[#FFF6F0] border border-[#E8E2D8] rounded-lg text-[11px] text-[#3D1F0D] space-y-2">
                    <p>1. Cari <b>@BotFather</b> di Telegram, kirim <b>/newbot</b></p>
                    <p>2. Copy <b>API Token</b> ke field di atas</p>
                    <p>3. Cari <b>@userinfobot</b> untuk mendapatkan <b>Chat ID</b> Anda</p>
                  </div>
                )}
                
                <button onClick={handleTest} disabled={testing} className="btn-secondary text-[11px] w-full py-1.5 justify-center mt-2">
                   {testing ? 'Mengirim...' : 'Test Koneksi Bot'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Email Card */}
        <div className="card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
                <DuoIcon name="Mail" size={20} color="#EA580C" />
              </div>
              <Toggle checked={form.email_enabled} onChange={() => up('email_enabled', !form.email_enabled)} color={color}/>
            </div>
            <h4 className="font-bold text-sm mb-1">Email Pemberitahuan</h4>
            <p className="text-xs text-[#6B6860] mb-4">Kirim salinan struk dan notifikasi sistem ke alamat email.</p>
            
            {form.email_enabled && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                <div>
                  <label className="text-[10px] font-bold text-[#8A877F] uppercase mb-1 block">Email Admin/Toko</label>
                  <input type="email" className="input text-xs py-1.5" value={form.email_address}
                    onChange={e => up('email_address', e.target.value)} placeholder="admin@toko.com"/>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* WhatsApp Manual Card */}
        <div className="card p-5 flex flex-col justify-between md:col-span-2">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                <DuoIcon name="MessageCircle" size={20} color="#16A34A" />
              </div>
              <div>
                <h4 className="font-bold text-sm">WhatsApp wa.me (Manual)</h4>
                <p className="text-xs text-[#6B6860]">Tambahkan tombol hubungi pelanggan langsung ke WhatsApp di info pesanan.</p>
              </div>
            </div>
            <div className="flex items-center gap-4 border-l pl-4 border-[#E8E6E1]">
              <div className="hidden sm:block">
                 <input className="input font-mono text-xs w-36 py-1.5" value={form.wame_phone}
                  onChange={e => {
                    let val = e.target.value.replace(/\D/g, '')
                    if (val.startsWith('08')) val = '62' + val.slice(1)
                    up('wame_phone', val)
                  }} placeholder="62812..."/>
              </div>
              <Toggle checked={form.wame_enabled} onChange={() => up('wame_enabled', !form.wame_enabled)} color={color}/>
            </div>
          </div>
        </div>

      </div>

      {/* Standard Save Button */}
      <div className="pt-6">
        <button onClick={save} disabled={saving}
          className="btn text-sm font-bold px-8 py-3 rounded-xl transition-all active:scale-[0.98] shadow-md hover:opacity-90"
          style={{ background: color, color: onColor, opacity: saving ? 0.7 : 1 }}>
          {saving ? 'Menyimpan…' : 'Simpan Perubahan'}
        </button>
      </div>

    </div>
  )
}
