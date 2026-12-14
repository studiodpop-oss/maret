'use client'
import { useState, useRef } from 'react'
import DuoIcon from '@/components/ui/DuoIcon'
import { useRouter } from 'next/navigation'
import { contrastColor } from '@/lib/utils'
import { toast } from '@/components/ui/Toast'

export default function ProfileClient({ user }: { user: any }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })
  
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  })

  const fileRef = useRef<HTMLInputElement>(null)
  const isGoogleConnected = user?.isGoogleUser

  // Password strength logic
  const getStrength = (p: string) => {
    if (!p) return 0
    let score = 0
    if (p.length >= 8) score++
    if (/[A-Z]/.test(p)) score++
    if (/[0-9]/.test(p)) score++
    if (/[^A-Za-z0-9]/.test(p)) score++
    return score
  }
  const strength = getStrength(passwords.new)
  const strengthLabels = ['Sangat Lemah', 'Lemah', 'Sedang', 'Kuat', 'Sangat Kuat']
  const strengthColors = ['#A3A098', '#EF4444', '#F59E0B', '#10B981', '#059669']

  async function updateProfile() {
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, phone: form.phone })
      })
      if (!res.ok) throw new Error('Gagal memperbarui profil')
      setSuccess('Profil berhasil diperbarui!')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function updatePassword() {
    // Only require current password if they already have a local password set
    if (!isGoogleConnected && !passwords.current) {
      setError('Masukkan password saat ini untuk verifikasi.')
      return
    }
    
    if (passwords.new !== passwords.confirm) {
      setError('Konfirmasi password tidak cocok.')
      return
    }
    if (passwords.new.length < 8) {
      setError('Password baru minimal 8 karakter.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')
    const res = await fetch('/api/users/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current: passwords.current, password: passwords.new })
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      setError(data.error || 'Gagal mengubah password.')
    } else {
      setSuccess(isGoogleConnected ? 'Password berhasil dibuat! Sekarang Anda bisa login via Email/Password.' : 'Password berhasil diubah dengan aman!')
      setPasswords({ current: '', new: '', confirm: '' })
      router.refresh()
    }
    setLoading(false)
  }

  async function handleAvatarUpload(file: File) {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Gagal', 'Ukuran foto maksimal 2MB')
      return
    }

    try {
      setUploading(true)
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', 'avatars')
      const up = await fetch('/api/upload', { method: 'POST', body: fd })
      const upData = await up.json()
      if (!up.ok) throw new Error(upData.error || 'Upload gagal')

      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar_url: upData.url })
      })
      if (!res.ok) throw new Error('Gagal menyimpan foto profil')

      toast.success('Berhasil', 'Foto profil diperbarui')
      router.refresh()
    } catch (error: any) {
      toast.error('Gagal', error.message || 'Gagal mengunggah foto')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-[#1A1916] mb-2">Pengaturan Profil</h1>
        <p className="text-[#6B6860]">Kelola informasi pribadi dan keamanan akun Anda</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: Identity & Avatar */}
        <div className="lg:col-span-1 border-r border-[#E8E6E1] pr-0 lg:pr-8">
          <div className="flex flex-col items-center text-center">
            <div className="relative group">
              <div className="w-32 h-32 rounded-3xl bg-white border-4 border-[#F5F4F1] shadow-xl overflow-hidden flex items-center justify-center mb-4 transition-all duration-300 group-hover:border-[#3D1F0D50]">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} className="w-full h-full object-cover" alt="Avatar" />
                ) : (
                  <span className="text-4xl font-black text-[#A3A098] uppercase">
                    {user?.email?.[0]}
                  </span>
                )}
              </div>
              <button 
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-2 right-2 w-10 h-10 rounded-2xl bg-[#1A1916] text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all outline-none border-2 border-white cursor-pointer"
              >
                <DuoIcon name={uploading ? 'Loader' : 'Camera'} size={18} color="white" className={uploading ? 'animate-spin' : ''} />
              </button>
              <input ref={fileRef} type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files?.[0] && handleAvatarUpload(e.target.files[0])} />
            </div>
            
            <h2 className="text-lg font-bold text-[#1A1916] mb-1">
              {user?.name || 'User Maret'}
            </h2>
            <p className="text-xs font-semibold text-[#A3A098] uppercase tracking-widest mb-4">
              {isGoogleConnected ? 'Google User' : 'Email User'}
            </p>

            {isGoogleConnected && (
              <div className="flex flex-col gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#4285F4]/10 text-[#4285F4] text-[10px] font-bold border border-[#4285F4]/20 uppercase tracking-wider">
                  <DuoIcon name="Globe" size={12} color="#4285F4" /> Login via Google
                </div>
                {user?.isGoogleUser && (
                  <p className="text-[10px] text-orange-500 font-bold px-2">Set password untuk login via email</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Forms */}
        <div className="lg:col-span-2 space-y-8">
          {/* PERSONAL INFO */}
          <div className="card p-6 shadow-sm border-[#E8E6E1]/50">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#F5F4F1] flex items-center justify-center">
                <DuoIcon name="User" size={20} color="#3D1F0D" />
              </div>
              <div>
                <h3 className="font-bold text-[#1A1916]">Informasi Pribadi</h3>
                <p className="text-xs text-[#6B6860]">Detail data diri publik Anda</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="label">Nama Lengkap</label>
                <input 
                  className="input" 
                  value={form.name} 
                  onChange={e => setForm({...form, name: e.target.value})}
                  placeholder="Contoh: Budi Santoso" 
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Email Utama</label>
                  <input 
                    className="input bg-gray-50 opacity-60 cursor-not-allowed text-gray-500" 
                    value={form.email} 
                    disabled 
                    readOnly 
                  />
                </div>
                <div>
                  <label className="label">Nomor WhatsApp</label>
                  <input 
                    className="input" 
                    value={form.phone} 
                    onChange={e => setForm({...form, phone: e.target.value})}
                    placeholder="Contoh: 08123456789" 
                  />
                </div>
              </div>
            </div>

            <button 
              onClick={updateProfile}
              disabled={loading || uploading}
              className="mt-6 w-full py-3 bg-[#3D1F0D] text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:shadow-lg active:scale-95 transition-all disabled:opacity-50 border-none cursor-pointer"
            >
              {loading ? <DuoIcon name="Loader" className="animate-spin" size={18} /> : 'Simpan Perubahan'}
            </button>
          </div>

          {/* SECURITY & PASSWORD */}
          <div className="card p-6 border-[#3D1F0D]/10 bg-white shadow-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <DuoIcon name="Shield" size={80} color="#3D1F0D" />
            </div>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#FDE68A]/20 flex items-center justify-center">
                <DuoIcon name="Lock" size={20} color="#92400E" />
              </div>
              <div>
                <h3 className="font-bold text-[#1A1916]">
                  {isGoogleConnected && user?.isGoogleUser ? 'Buat Password Login' : 'Ganti Password Aman'}
                </h3>
                <p className="text-xs text-[#6B6860]">
                  {isGoogleConnected && user?.isGoogleUser 
                    ? 'Buat password agar Anda bisa login tanpa Google' 
                    : 'Verifikasi identitas Anda untuk mengubah akses'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {(!isGoogleConnected || !user?.isGoogleUser) && (
                <div>
                  <label className="label">Password Saat Ini</label>
                  <input 
                    type="password"
                    className="input" 
                    value={passwords.current} 
                    onChange={e => setPasswords({...passwords, current: e.target.value})}
                    placeholder="Wajib diisi"
                  />
                </div>
              )}

              <div className="border-t border-[#E8E6E1]/50 pt-4 mt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Password Baru</label>
                    <input 
                      type="password"
                      className="input" 
                      value={passwords.new} 
                      onChange={e => setPasswords({...passwords, new: e.target.value})}
                    />
                    {passwords.new && (
                      <div className="mt-2 text-[10px] font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: strengthColors[strength] }}>
                        <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden flex gap-1">
                          {[1, 2, 3, 4].map(i => (
                            <div key={i} className={`flex-1 transition-all duration-500 ${i <= strength ? '' : 'bg-transparent'}`} style={{ backgroundColor: i <= strength ? strengthColors[strength] : 'transparent' }} />
                          ))}
                        </div>
                        {strengthLabels[strength]}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="label">Konfirmasi Password Baru</label>
                    <input 
                      type="password"
                      className="input" 
                      value={passwords.confirm} 
                      onChange={e => setPasswords({...passwords, confirm: e.target.value})}
                    />
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={updatePassword}
              disabled={loading || (!isGoogleConnected && !passwords.current) || !passwords.new}
              className="mt-6 w-full py-3 bg-[#E8E6E1] text-[#1A1916] rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#3D1F0D] hover:text-white transition-all disabled:opacity-50 border-none cursor-pointer"
            >
              {loading ? <DuoIcon name="Loader" className="animate-spin" size={18} /> : 
                (isGoogleConnected && user?.isGoogleUser ? 'Buat Password Sekarang' : 'Ganti Password Sekarang')
              }
            </button>
          </div>

          {/* FEEDBACK MESSAGES */}
          {success && (
            <div className="animate-in fade-in slide-in-from-bottom-2 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center gap-3">
              <DuoIcon name="CheckCircle" size={18} color="#16A34A" />
              <p className="text-sm font-bold">{success}</p>
            </div>
          )}
          {error && (
            <div className="animate-in fade-in slide-in-from-bottom-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3">
              <DuoIcon name="AlertTriangle" size={18} color="#DC2626" />
              <p className="text-sm font-bold">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
