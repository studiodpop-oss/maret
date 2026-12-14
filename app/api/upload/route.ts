import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { requireOwnStore } from '@/lib/api-guard'
import { uploadDir } from '@/lib/uploads'

const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}
const MAX_BYTES = 5 * 1024 * 1024

/**
 * Image upload for logged-in store staff. Files are written to UPLOAD_DIR (default ./uploads)
 * under the caller's store id and served by app/uploads/[...path]/route.ts.
 */
export async function POST(req: NextRequest) {
  const { isValid, context, response } = await requireOwnStore()
  if (!isValid || !context) return response

  try {
    const formData = await req.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })

    const ext = ALLOWED[file.type]
    if (!ext) return NextResponse.json({ error: 'Hanya gambar JPG, PNG, WEBP atau GIF' }, { status: 400 })
    if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Ukuran maksimal 5 MB' }, { status: 400 })

    const folder = String(formData.get('folder') || 'general').replace(/[^a-z0-9_-]/gi, '').slice(0, 30) || 'general'
    const dir = join(uploadDir(), folder, context.storeId)
    await mkdir(dir, { recursive: true })

    const fileName = `${randomUUID()}.${ext}`
    await writeFile(join(dir, fileName), Buffer.from(await file.arrayBuffer()))

    const url = `/uploads/${folder}/${context.storeId}/${fileName}`
    return NextResponse.json({ url, path: url })
  } catch (error: any) {
    console.error('Upload Error:', error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
