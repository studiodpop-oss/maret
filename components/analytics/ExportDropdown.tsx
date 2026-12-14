'use client'

import { useState, useRef, useEffect } from 'react'
import DuoIcon from '@/components/ui/DuoIcon'

interface Props {
  onExport: (type: 'summary' | 'products' | 'customers' | 'inventory') => void
  fs: any
}

export default function ExportDropdown({ onExport, fs }: Props) {
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const options = [
    { label: 'Export Ringkasan', type: 'summary' as const, icon: 'Layout' },
    { label: 'Export Produk Terlaris', type: 'products' as const, icon: 'ShoppingBag' },
    { label: 'Export Data Pelanggan', type: 'customers' as const, icon: 'Users' },
    { label: 'Export Data Stok', type: 'inventory' as const, icon: 'Package' },
  ]

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E8E2D8] rounded-xl text-xs font-bold text-[#3D1F0D] hover:bg-gray-50 transition-colors shadow-sm"
        style={fs}
      >
        <DuoIcon name="Download" size={14} color="#C4622A" />
        Export CSV
        <DuoIcon name="ChevronDown" size={12} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E8E2D8] rounded-xl shadow-xl z-50 py-2 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {options.map((opt, i) => (
            <button
              key={i}
              onClick={() => {
                onExport(opt.type)
                setOpen(false)
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-[#3D1F0D] hover:bg-[#FFF8F4] transition-colors"
              style={fs}
            >
              <DuoIcon name={opt.icon as any} size={14} color="#C4622A" />
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
