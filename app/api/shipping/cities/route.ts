import { NextRequest, NextResponse } from 'next/server'
import { getRajaOngkirKey } from '@/lib/rajaongkir'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams.get('search') || ''
    // 1. RajaOngkir (Komerce) API key: platform_settings.shipping_providers.rajaongkir.api_key
    const apiKey = await getRajaOngkirKey()
    if (!apiKey) {
      console.error('[Shipping API] RajaOngkir API key is missing in platform_settings')
      return NextResponse.json([], { status: 200 }) // Return empty array to prevent frontend crash
    }

    // 2. Fetch from Komerce (Domestic Destination)
    const response = await fetch(`https://rajaongkir.komerce.id/api/v1/destination/domestic-destination?search=${encodeURIComponent(search)}&limit=10`, {
      headers: { 'key': apiKey }
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error('[Shipping API] Komerce Destination Error:', errText)
      return NextResponse.json([], { status: 200 })
    }

    const result = await response.json()
    
    if (result.meta?.code !== 200 || !Array.isArray(result.data)) {
      console.error('[Shipping API] Komerce API Error:', result.meta?.message)
      return NextResponse.json([], { status: 200 })
    }

    // 3. Map to old format for compatibility
    const cities = result.data.map((item: any) => ({
      city_id: item.id,
      city_name: item.city_name,
      district_name: item.district_name,
      subdistrict_name: item.subdistrict_name,
      province: item.province_name,
      zip_code: item.zip_code, // Crucial for auto-mapping
      label: item.label
    }))

    return NextResponse.json(cities)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
