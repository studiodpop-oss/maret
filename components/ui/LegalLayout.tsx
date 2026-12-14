'use client'

import React from 'react'
import LandingNav from './LandingNav'
import Footer from './Footer'

export default function LegalLayout({ children, title, updated }: { children: React.ReactNode, title: string, updated: string }) {
  return (
    <>
      <style jsx>{`
        .legal-container{
          background: #FAFAF7;
          min-height: 100vh;
          font-family: 'Plus Jakarta Sans', sans-serif;
          color: var(--lp-brown);
        }
        .legal-content{
          max-width: 800px;
          margin: 0 auto;
          padding: 140px 6% 100px;
        }
        .legal-title{
          font-family: 'Sora', sans-serif;
          font-size: 42px;
          font-weight: 800;
          color: var(--lp-brown);
          margin-bottom: 8px;
          letter-spacing: -0.02em;
        }
        .legal-date{
          font-size: 14px;
          color: var(--lp-text-muted);
          margin-bottom: 48px;
        }
        .legal-body{
          line-height: 1.8;
          font-size: 16px;
          color: #4A3A2F;
        }
        .legal-body h2{
          font-family: 'Sora', sans-serif;
          font-size: 22px;
          font-weight: 700;
          color: var(--lp-brown);
          margin: 48px 0 16px;
        }
        .legal-body p{
          margin-bottom: 24px;
        }
        .legal-body ul{
          margin-bottom: 24px;
          padding-left: 20px;
        }
        .legal-body li{
          margin-bottom: 12px;
        }
        @media(max-width:768px){
          .legal-title{font-size: 32px;}
          .legal-content{padding-top: 110px;}
        }
      `}</style>
      
      <div className="legal-container">
        <LandingNav />
        <main className="legal-content">
          <h1 className="legal-title">{title}</h1>
          <div className="legal-date">Terakhir diperbarui: {updated}</div>
          <div className="legal-body">
            {children}
          </div>
        </main>
        <Footer />
      </div>
    </>
  )
}
