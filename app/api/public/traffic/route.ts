import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { store_id, event_type, visitor_id, source, path, referrer, metadata } = await req.json()
    
    await db.query(`
      INSERT INTO public.store_traffic 
      (store_id, event_type, visitor_id, source, path, referrer, metadata)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [store_id, event_type, visitor_id, source, path, referrer, metadata || {}])

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
