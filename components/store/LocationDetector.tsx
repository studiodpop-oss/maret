'use client'
import { useState } from 'react'

export interface DetectedAddress {
  full: string
  district: string   // kecamatan
  city: string       // kota/kabupaten
  province: string
  postal_code: string
}

interface Props {
  onDetected: (address: DetectedAddress) => void
}

// ─── Helper: Normalize Indonesian province names ───────────────────────────
function normalizeProvince(raw: string): string {
  if (!raw) return ''
  const map: Record<string, string> = {
    'jawa barat': 'Jawa Barat',
    'jawa tengah': 'Jawa Tengah',
    'jawa timur': 'Jawa Timur',
    'dki jakarta': 'DKI Jakarta',
    'jakarta': 'DKI Jakarta',
    'daerah khusus ibukota jakarta': 'DKI Jakarta',
    'di yogyakarta': 'DI Yogyakarta',
    'daerah istimewa yogyakarta': 'DI Yogyakarta',
    'banten': 'Banten',
    'sumatera utara': 'Sumatera Utara',
    'sumatera selatan': 'Sumatera Selatan',
    'sumatera barat': 'Sumatera Barat',
    'kalimantan barat': 'Kalimantan Barat',
    'kalimantan timur': 'Kalimantan Timur',
    'kalimantan selatan': 'Kalimantan Selatan',
    'kalimantan tengah': 'Kalimantan Tengah',
    'kalimantan utara': 'Kalimantan Utara',
    'sulawesi selatan': 'Sulawesi Selatan',
    'sulawesi utara': 'Sulawesi Utara',
    'sulawesi tengah': 'Sulawesi Tengah',
    'sulawesi tenggara': 'Sulawesi Tenggara',
    'sulawesi barat': 'Sulawesi Barat',
    'nusa tenggara barat': 'Nusa Tenggara Barat',
    'nusa tenggara timur': 'Nusa Tenggara Timur',
    'papua': 'Papua',
    'papua barat': 'Papua Barat',
    'maluku': 'Maluku',
    'maluku utara': 'Maluku Utara',
    'aceh': 'Aceh',
    'lampung': 'Lampung',
    'bengkulu': 'Bengkulu',
    'jambi': 'Jambi',
    'riau': 'Riau',
    'kepulauan riau': 'Kepulauan Riau',
    'kepulauan bangka belitung': 'Kepulauan Bangka Belitung',
    'gorontalo': 'Gorontalo',
    'bali': 'Bali',
  }
  const lower = raw.toLowerCase().trim()
  return map[lower] || raw.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
}

// ─── Helper: Normalize Indonesian city names ───────────────────────────────
function normalizeCity(raw: string): string {
  if (!raw) return ''
  // Remove common prefixes that are redundant for display
  const cleaned = raw
    .replace(/^(kabupaten|kab\.|kota)\s+/i, '')
    .trim()
  return cleaned.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
}

// ─── Strategy 1: Nominatim (OSM) — most detailed for Indonesia ────────────
async function geocodeNominatim(lat: number, lon: number): Promise<DetectedAddress | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?` +
      `format=json&lat=${lat}&lon=${lon}` +
      `&addressdetails=1&zoom=18&accept-language=id`,
      {
        headers: {
          'User-Agent': 'MaretPOS/1.0 (maret.in)',
          'Accept-Language': 'id',
        },
      }
    )
    if (!res.ok) return null
    const data = await res.json()
    const a = data.address || {}

    // Build street address - Indonesian OSM often has these fields
    const road = a.road || a.pedestrian || a.footway || a.path || a.residential || ''
    const houseNo = a.house_number ? ` No.${a.house_number}` : ''
    const hamlet = a.hamlet || ''
    const neighbourhood = a.neighbourhood || ''
    const village = a.village || a.suburb || ''
    const subdistrict = a.city_district || a.subdistrict || a.quarter || ''

    // Compose street line
    const streetParts = [road + houseNo, hamlet, neighbourhood, village].filter(Boolean)
    const streetLine = streetParts.join(', ')

    // City: prefer city > regency > county > town > municipality
    const rawCity = a.city || a.regency || a.county || a.town || a.municipality || ''
    // Province: prefer state > province
    const rawProvince = a.state || a.province || ''

    if (!rawCity && !rawProvince) return null

    return {
      full: streetLine || data.display_name?.split(',').slice(0, 3).join(', ') || '',
      district: normalizeCity(subdistrict || village || neighbourhood),
      city: normalizeCity(rawCity),
      province: normalizeProvince(rawProvince),
      postal_code: a.postcode || '',
    }
  } catch {
    return null
  }
}

// ─── Strategy 2: BigDataCloud (free, no key needed, Indonesia-aware) ───────
async function geocodeBigDataCloud(lat: number, lon: number): Promise<DetectedAddress | null> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?` +
      `latitude=${lat}&longitude=${lon}&localityLanguage=id`
    )
    if (!res.ok) return null
    const data = await res.json()

    // BigDataCloud gives us localityInfo with ranked tiers
    const city = data.city || data.locality || data.principalSubdivision || ''
    const province = data.principalSubdivision || ''
    const postcode = data.postcode || ''

    // Try to get a street-level address from localityInfo
    const localityInfoOrders = (data.localityInfo?.administrative || [])
    const kelurahan = localityInfoOrders.find((x: any) => x.adminLevel === 7)?.name || ''
    const kecamatan = localityInfoOrders.find((x: any) => x.adminLevel === 6)?.name || ''

    if (!city && !province) return null

    return {
      full: [kelurahan, kecamatan].filter(Boolean).join(', ') || data.locality || '',
      district: normalizeCity(kecamatan || kelurahan || ''),
      city: normalizeCity(city),
      province: normalizeProvince(province),
      postal_code: postcode,
    }
  } catch {
    return null
  }
}

// ─── Strategy 3: Merge best fields from both results ─────────────────────
function mergeResults(primary: DetectedAddress | null, secondary: DetectedAddress | null): DetectedAddress | null {
  if (!primary && !secondary) return null
  if (!primary) return secondary
  if (!secondary) return primary

  // Prefer primary (Nominatim) for street address since it's more detailed
  // Prefer secondary (BigDataCloud) for city/province if Nominatim returns empty or odd values
  return {
    full: primary.full || secondary.full,
    district: primary.district || secondary.district,
    city: primary.city || secondary.city,
    province: primary.province || secondary.province,
    postal_code: primary.postal_code || secondary.postal_code,
  }
}

// ─── Main Component ──────────────────────────────────────────────────────
export default function LocationDetector({ onDetected }: Props) {
  const [status, setStatus] = useState<
    'idle' | 'requesting' | 'geocoding' | 'done' | 'error'
  >('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [accuracy, setAccuracy] = useState<number | null>(null)

  async function detect() {
    if (!navigator.geolocation) {
      setStatus('error')
      setErrorMsg('Browser kamu tidak mendukung GPS.')
      return
    }

    setStatus('requesting')
    setErrorMsg('')
    setAccuracy(null)

    // Get position with high accuracy, retry with lower accuracy on timeout
    const getPosition = (): Promise<GeolocationPosition> =>
      new Promise((resolve, reject) => {
        // First try: high accuracy (GPS chip)
        navigator.geolocation.getCurrentPosition(resolve, (err) => {
          if (err.code === err.TIMEOUT) {
            // Fallback: allow network-based location
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: false,
              timeout: 10000,
              maximumAge: 0,
            })
          } else {
            reject(err)
          }
        }, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0, // Never use cached GPS — always fresh
        })
      })

    try {
      const position = await getPosition()
      const { latitude, longitude, accuracy: acc } = position.coords
      setAccuracy(Math.round(acc))
      setStatus('geocoding')

      // Run both geocoders in parallel for best coverage
      const [nominatimResult, bigdataResult] = await Promise.allSettled([
        geocodeNominatim(latitude, longitude),
        geocodeBigDataCloud(latitude, longitude),
      ])

      const nominatim = nominatimResult.status === 'fulfilled' ? nominatimResult.value : null
      const bigdata = bigdataResult.status === 'fulfilled' ? bigdataResult.value : null

      const merged = mergeResults(nominatim, bigdata)

      if (!merged || (!merged.city && !merged.province && !merged.full)) {
        setStatus('error')
        setErrorMsg('Gagal mendapatkan alamat dari koordinat. Silakan isi manual.')
        return
      }

      setStatus('done')
      onDetected(merged)
      setTimeout(() => setStatus('idle'), 4000)

    } catch (err: any) {
      console.warn('GPS failed, attempting IP fallback...', err)
      
      // FALLBACK: IP-based Geolocation if GPS is denied or unavailable
      setStatus('geocoding')
      try {
        const ipRes = await fetch('http://ip-api.com/json/')
        const ipData = await ipRes.json()
        
        if (ipData && ipData.status === 'success') {
          const detected = {
            full: '',
            district: '',
            city: normalizeCity(ipData.city || ''),
            province: normalizeProvince(ipData.regionName || ''),
            postal_code: ipData.zip || '',
          }
          
          setStatus('done')
          onDetected(detected)
          setTimeout(() => setStatus('idle'), 4000)
          return
        }
      } catch (ipErr) {
        console.error('IP fallback also failed', ipErr)
      }

      setStatus('error')
      switch (err?.code) {
        case 1: // PERMISSION_DENIED
          setErrorMsg('Izin lokasi ditolak. (Mencoba pakai IP...)')
          break
        case 2: // POSITION_UNAVAILABLE
          setErrorMsg('Sinyal GPS tidak tersedia.')
          break
        case 3: // TIMEOUT
          setErrorMsg('GPS timeout.')
          break
        default:
          setErrorMsg('Gagal mendapatkan lokasi.')
      }
    }
  }

  const config = {
    idle: {
      label: 'Deteksi Lokasi Otomatis',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
          <path d="M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M19.07 4.93l-2.12 2.12M7.05 16.95l-2.12 2.12"/>
        </svg>
      ),
      bg: 'transparent',
      border: '#C4622A',
      color: '#C4622A',
      disabled: false,
    },
    requesting: {
      label: 'Menunggu izin GPS...',
      icon: <Spinner />,
      bg: '#FDF5F0',
      border: '#C4622A',
      color: '#C4622A',
      disabled: true,
    },
    geocoding: {
      label: 'Mengambil alamat...',
      icon: <Spinner />,
      bg: '#FDF5F0',
      border: '#C4622A',
      color: '#C4622A',
      disabled: true,
    },
    done: {
      label: accuracy
        ? `Lokasi terdeteksi! (±${accuracy}m)`
        : 'Lokasi berhasil dideteksi!',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10"/>
          <path d="m9 12 2 2 4-4"/>
        </svg>
      ),
      bg: '#D8F3DC',
      border: '#2D6A4F',
      color: '#2D6A4F',
      disabled: true,
    },
    error: {
      label: 'Gagal — Coba Lagi',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10"/>
          <path d="m15 9-6 6M9 9l6 6"/>
        </svg>
      ),
      bg: '#FEF2F2',
      border: '#FCA5A5',
      color: '#DC2626',
      disabled: false,
    },
  }

  const c = config[status]

  return (
    <div style={{marginBottom:'16px'}}>
      <button
        type="button"
        onClick={detect}
        disabled={c.disabled}
        style={{
          display:'flex', alignItems:'center', justifyContent:'center',
          gap:'8px', width:'100%',
          padding:'12px 16px', borderRadius:'12px',
          border:`1.5px dashed ${c.border}`,
          background:c.bg, color:c.color,
          fontSize:'14px', fontWeight:600,
          cursor: c.disabled ? 'not-allowed' : 'pointer',
          transition:'all .2s',
          opacity: c.disabled && status !== 'done' ? 0.8 : 1,
        }}
      >
        {c.icon}
        {c.label}
      </button>

      {status === 'error' && errorMsg && (
        <div style={{
          marginTop:'8px', padding:'10px 14px',
          background:'#FEF2F2', borderRadius:'8px',
          border:'1px solid #FECACA',
          fontSize:'12px', color:'#DC2626',
          display:'flex', gap:'6px', alignItems:'flex-start',
        }}>
          <span style={{flexShrink:0}}>⚠</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Accuracy tip for user */}
      {status === 'idle' && (
        <p style={{
          textAlign: 'center', fontSize: '11px', color: '#B4A898',
          marginTop: '6px', marginBottom: 0,
        }}>
          💡 Aktifkan GPS untuk hasil terbaik
        </p>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

function Spinner() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2"
      style={{animation:'spin 0.8s linear infinite', flexShrink:0}}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  )
}
