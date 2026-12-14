'use client'
import { useState } from 'react'

import DuoIcon from '@/components/ui/DuoIcon'

export default function CopyURLButton({ url, color = '#2563EB' }: { url: string; color?: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button onClick={handleCopy} className="btn-secondary px-3 py-2 text-xs flex items-center gap-2">
      <DuoIcon name={copied ? "Check" : "Copy"} size={14} color={copied ? "#16A34A" : "#6B6860"} />
      {copied ? 'Tersalin' : 'Salin URL'}
    </button>
  )
}
