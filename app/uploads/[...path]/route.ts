import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join, normalize, sep } from 'path'
import { uploadDir } from '@/lib/uploads'

const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' }

/** Serves files written by /api/upload (files added after `next build` are not served from /public). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  const base = uploadDir()
  const full = normalize(join(base, ...path))
  const ext = full.split('.').pop()?.toLowerCase() || ''
  if (!full.startsWith(base + sep) || !TYPES[ext]) return new NextResponse('Not found', { status: 404 })

  try {
    const data = await readFile(full)
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': TYPES[ext],
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new NextResponse('Not found', { status: 404 })
  }
}
