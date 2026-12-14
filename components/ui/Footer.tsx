'use client'

import React from 'react'
import Link from 'next/link'
import { APP_DOMAIN } from '@/lib/constants'
import DuoIcon from './DuoIcon'
import NewsletterForm from './NewsletterForm'

export default function Footer() {
  return (
    <>


      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-grid">
            <div className="lp-fcol-brand">
              <div className="lp-fbrand">
                <img src="/logo_maret.svg" alt="Maret" style={{height:'36px', width:'auto', display:'block', filter:'brightness(0) invert(1)', opacity:0.95}} />
              </div>
              <p className="lp-ftagline">Solusi kasir digital &amp; toko online all-in-one untuk memodernisasi UMKM Indonesia. Kelola semuanya dari genggaman Anda.</p>
              <div className="lp-fsocials">
                <a href="https://instagram.com/maretapp" className="lp-fsoc-link" title="Instagram"><DuoIcon name={"Camera" as any} size={18} /></a>
                <a href="https://facebook.com/maretapp" className="lp-fsoc-link" title="Facebook"><DuoIcon name={"Globe" as any} size={18} /></a>
                <a href="https://twitter.com/maretapp" className="lp-fsoc-link" title="Twitter"><DuoIcon name={"Send" as any} size={18} /></a>
                <a href="https://wa.me/6289628147748" className="lp-fsoc-link" title="WhatsApp"><DuoIcon name={"MessageCircle" as any} size={18} /></a>
              </div>
            </div>
            
            <div>
              <div className="lp-fcol-title">Produk</div>
              <ul className="lp-flinks">
                <li><Link href="/#fitur">Fitur Utama</Link></li>
                <li><Link href="/#harga">Harga &amp; Paket</Link></li>
                <li><Link href="/#cara-kerja">Cara Kerja</Link></li>
                <li><Link href="/register">Mulai Gratis</Link></li>
                <li><Link href="/login">Dashboard Seller</Link></li>
              </ul>
            </div>
            
            <div>
              <div className="lp-fcol-title">Bantuan &amp; Info</div>
              <ul className="lp-flinks">
                <li><Link href="/#faq">Pusat Bantuan (FAQ)</Link></li>
                <li><a href="https://wa.me/6289628147748">WhatsApp Support</a></li>
                <li><a href={`mailto:halo@${APP_DOMAIN}`}>Email: halo@{APP_DOMAIN}</a></li>
                <li><Link href="/privacy">Kebijakan Privasi</Link></li>
                <li><Link href="/terms">Syarat &amp; Ketentuan</Link></li>
              </ul>
            </div>
            
            <div className="lp-fnewsletter">
              <div className="lp-fcol-title">Berlangganan</div>
              <p className="lp-fnews-desc">Dapatkan tips bisnis dan pembaruan fitur langsung di inbox Anda.</p>
              <NewsletterForm />
            </div>
          </div>
          
          <div className="lp-fbottom">
            <div className="lp-fcopy">© 2026 Maret | Platform UMKM Indonesia | Seluruh hak cipta dilindungi.</div>
            <div className="lp-fmade">
              Dibuat oleh 
              <a href="https://dpop.studio" style={{color:'inherit', textDecoration: 'none', marginLeft: '4px'}}>dpopstudio</a> | Serang, Indonesia
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
