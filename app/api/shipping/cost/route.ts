import { NextRequest, NextResponse } from 'next/server'
import { getRajaOngkirKey } from '@/lib/rajaongkir'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { origin, destination, weight, courier } = await req.json()
    
    if (!origin || !destination || !weight || !courier) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
    }

    // 1. RajaOngkir (Komerce) API key: platform_settings.shipping_providers.rajaongkir.api_key
    const apiKey = await getRajaOngkirKey()
    if (!apiKey) {
      console.error('[Shipping API] RajaOngkir API key is missing in platform_settings')
      return NextResponse.json([], { status: 200 })
    }

    // 2. Fetch from Komerce (Domestic Cost)
    // Map courier code: pos -> pov (Komerce usage)
    const kCourier = courier.toLowerCase() === 'pos' ? 'pov' : courier.toLowerCase()
    
    // Komerce expects application/x-www-form-urlencoded and weight in Grams
    const params = new URLSearchParams()
    params.append('origin', String(origin))
    params.append('destination', String(destination))
    params.append('weight', String(weight)) // grams from frontend
    params.append('courier', kCourier)

    const response = await fetch('https://rajaongkir.komerce.id/api/v1/calculate/domestic-cost', {
      method: 'POST',
      headers: {
        'key': apiKey,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error('[Shipping API] Komerce Cost Error:', errText)
      return NextResponse.json({ error: 'Failed to fetch cost from Komerce' }, { status: 400 })
    }

    const result = await response.json()
    
    if (result.meta?.code !== 200 || !Array.isArray(result.data)) {
      console.error('[Shipping API] Komerce API Error:', result.meta?.message)
      // Return empty array instead of error if not found to avoid crashing UI
      return NextResponse.json([], { status: 200 })
    }

    // 3. Transform & Group flat Komerce response to nested RajaOngkir format
    const grouped: Record<string, any> = {}
    
    result.data.forEach((item: any) => {
      const code = item.code.toLowerCase() === 'pov' ? 'pos' : item.code
      if (!grouped[code]) {
        grouped[code] = {
          code: code,
          name: item.name,
          costs: []
        }
      }
      grouped[code].costs.push({
        service: item.service,
        description: item.description,
        cost: [{
          value: item.cost,
          etd: item.etd
        }]
      })
    })

    const legacyFormat = Object.values(grouped)

    return NextResponse.json(legacyFormat)
  } catch (err: any) {
    console.error('[Shipping API] Fatal Error:', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
