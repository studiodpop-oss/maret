import { NextResponse } from 'next/server'

/**
 * Village (kelurahan/desa) lookup used by Settings → Profil.
 * The hosted version used a private regional-data source; it is not part of the open-source build,
 * so this returns an empty list and the field stays optional.
 */
export async function GET() {
  return NextResponse.json({ data: [], available: false, message: 'Village lookup is not available in the open-source build.' })
}
