'use client'

import React from 'react'
import Link from 'next/link'
import DuoIcon from './DuoIcon'

export default function LandingNav() {
  return (
    <>
      <style jsx>{`
        .lp-nav{
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 72px;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--lp-cream-border);
          z-index: 1000;
          display: flex;
          align-items: center;
          padding: 0 6%;
        }
        .lp-nav-inner{
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .lp-logo{
          height: 32px;
          width: auto;
          display: block;
        }
        .lp-back{
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 600;
          color: var(--lp-brown);
          text-decoration: none;
          transition: transform 0.2s;
        }
        .lp-back:hover{
          transform: translateX(-4px);
        }
        .lp-btn{
          background: var(--lp-accent);
          color: #fff;
          padding: 10px 20px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          transition: all 0.2s;
        }
        .lp-btn:hover{
          background: #d8733a;
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(196, 98, 42, 0.15);
        }
      `}</style>
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <Link href="/" className="lp-back">
            <DuoIcon name="ArrowLeft" size={18} color="var(--lp-brown)" />
            <span>Beranda</span>
          </Link>
          <Link href="/">
            <img src="/logo_maret.svg" alt="Maret" className="lp-logo" />
          </Link>
          <Link href="/register" className="lp-btn">
            Mulai Gratis
          </Link>
        </div>
      </nav>
    </>
  )
}
