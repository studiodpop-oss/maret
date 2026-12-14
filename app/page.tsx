import Link from 'next/link'
import { getUser } from '@/lib/auth'
import { db } from '@/lib/db'
import DuoIcon from '@/components/ui/DuoIcon'
import NewsletterForm from '@/components/ui/NewsletterForm'
import Footer from '@/components/ui/Footer'
import LogoutButton from '@/components/ui/LogoutButton'
import ArcCarousel from '@/components/landing/ArcCarousel'

import { cookies } from 'next/headers'

export const metadata = {
  title: 'Maret | Platform Kasir & Toko Online untuk UMKM Indonesia',
  description: 'Kelola kasir, produk, dan toko online dari satu dashboard. Gratis untuk memulai.',
}
export const dynamic = 'force-dynamic';

const FEATURE_DISPLAY_MAP: Record<string, string> = {
  'max_products': 'Batas Produk Aktif',
  'max_orders_per_month': 'Batas Transaksi/Bulan',
  'pos': 'Kasir Digital (POS)',
  'online_store': 'Toko Online Mandiri',
  'sales_reports': 'Laporan Penjualan Lengkap',
  'inventory_pro': 'Stok & Inventaris (Pro)',
  'staff_management': 'Manajemen Staff & Akses',
  'multi_branch': 'Manajemen Multi-Cabang',
  'whatsapp_notif': 'Notifikasi WhatsApp',
  'dine_in_qr': 'Dine-in QR Order',
  'payment_midtrans': 'Integrasi Midtrans (Otomatis)',
  'qris_payment': 'Pembayaran QRIS',
  'custom_domain': 'Custom Domain (.com/.id)',
  'print_receipt': 'Print Receipt (Cetak Struk)',
  'printer_auto': 'Printer Auto Link',
  'max_cashiers': 'Batas Kasir Aktif',
  'analytics_pro': 'Dashboard Analitik Pro',
  'unlimited_banners': 'Batas Banner Toko',
  'telegram_notif': 'Notifikasi Telegram',
  'order_whatsapp': 'Order via WhatsApp',
  'unlimited_all': 'Semua Fitur Tanpa Batas',
  'dedicated_am': 'Dedicated Account Manager',
  'custom_api': 'Custom API / Integration',
  'prio_support': 'Prioritas Support 24/7',
};

const MASTER_FEATURE_ORDER = [
  'max_products',
  'max_orders_per_month',
  'pos',
  'online_store',
  'sales_reports',
  'inventory_pro',
  'staff_management',
  'multi_branch',
  'whatsapp_notif',
  'payment_midtrans',
  'qris_payment',
  'dine_in_qr',
  'custom_domain',
  'print_receipt',
  'printer_auto',
  'max_cashiers',
  'unlimited_banners',
  'telegram_notif',
  'order_whatsapp',
  'analytics_pro',
  'unlimited_all',
  'dedicated_am',
  'custom_api',
  'prio_support'
];

const TIER_DESCRIPTIONS = [
  'Cocok untuk toko tingkat awal',        // Tier 1 (Rendah)
  'Cocok untuk bisnis yang berkembang',   // Tier 2 (Sedang)
  'Cocok untuk bisnis skala besar',       // Tier 3 (Tinggi)
];

const LP_CSS = `
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap');
        :root{
          --brown: var(--lp-brown, #3D1F0D);
          --accent: var(--lp-accent, #C4622A);
          --accent-light: var(--lp-accent-light, #F5EBE0);
          --cream: var(--lp-cream, #FAFAF7);
          --cream-dark: var(--lp-cream-dark, #F2EFE8);
          --cream-border: var(--lp-cream-border, #E8E2D8);
          --green: var(--lp-green, #2D6A4F);
          --green-light: var(--lp-green-light, #D8F3DC);
          --text: #1A0F08;
          --text-muted: var(--lp-text-muted, #8A7060);
          --sans:'DM Sans',sans-serif;
          --serif: var(--lp-serif, serif);
        }
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        html{scroll-behavior:smooth}
        body{font-family:var(--sans);background:var(--cream);color:var(--text);line-height:1.6;overflow-x:hidden}
        
        .lp-header-fixed{position:sticky;top:0;left:0;right:0;z-index:1000}
        .lp-banner{background:var(--accent);color:#fff;padding:12px 16px;text-align:center;font-size:12px;font-weight:700;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;position:fixed;bottom:0;left:0;width:100%;z-index:1001;line-height:1.4;letter-spacing:0.02em;box-shadow:0 -4px 20px rgba(0,0,0,0.15);text-decoration:none;cursor:pointer;transition:transform 0.2s}
        .lp-banner:hover{transform:translateY(-2px)}

        .lp-nav{height:72px;display:flex;align-items:center;justify-content:space-between;padding:0 6%;transition:all .3s ease;backdrop-filter:blur(16px);border-bottom:none;background:rgba(255,255,255,0.8);position:relative;z-index:1000}
        .lp-nav.scrolled{background:rgba(255,255,255,0.95);height:64px;box-shadow:0 10px 30px rgba(0,0,0,0.04)}
        
        .lp-logo{height:32px;display:flex;align-items:center;transition:transform .2s}
        .lp-logo:hover{transform:scale(1.02)}
        .lp-logo img{height:100%; width:auto}

        .lp-nav-links{display:flex;gap:32px;position:absolute;left:50%;transform:translateX(-50%)}
        .lp-nav-links a{font-size:14px;font-weight:600;color:var(--brown);opacity:0.7;transition:opacity .2s;white-space:nowrap;text-decoration:none}
        .lp-nav-links a:hover{opacity:1;text-decoration:none}

        .lp-nav-actions{display:flex;gap:16px;align-items:center}
        .lp-btn-ghost{padding:10px 20px;font-size:14px;font-weight:700;color:var(--brown);transition:all .2s;opacity:0.8;text-decoration:none;display:flex;align-items:center;gap:8px}
        .lp-btn-ghost:hover{opacity:1;text-decoration:none}

        .lp-btn-nav{background:var(--brown);color:#fff;padding:10px 24px;border-radius:12px;font-size:14px;font-weight:700;display:flex;align-items:center;gap:8px;transition:all .3s ease;box-shadow:0 6px 16px rgba(61,31,13,0.15);text-decoration:none;position:relative;z-index:5}
        .lp-btn-nav:hover{background:var(--accent);transform:translateY(-2px);box-shadow:0 10px 20px rgba(196,98,42,0.2)}

        /* Mobile Menu Toggle */
        .lp-menu-toggle{display:none;width:40px;height:40px;border-radius:10px;background:var(--accent-light);border:none;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;z-index:2000}
        
        /* Mobile Menu Drawer */
        .lp-mobile-menu{position:fixed;top:0;right:-100%;width:320px;height:100vh;background:#fff;z-index:1999;display:flex;flex-direction:column;transition:0.4s cubic-bezier(0.4, 0, 0.2, 1);box-shadow:-20px 0 60px rgba(61,31,13,0.15);visibility:hidden;pointer-events:none}
        .lp-mobile-menu.open{right:0;visibility:visible;pointer-events:all}
        .lp-mobile-menu-header{padding:20px 24px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--cream-border)}
        .lp-mobile-menu-body{padding:12px;display:flex;flex-direction:column;gap:4px;flex:1;overflow-y:auto}
        .lp-mobile-menu-footer{padding:24px;display:flex;flex-direction:column;gap:12px;border-top:1px solid var(--cream-border);background:var(--cream)}
        .lp-mobile-menu .lp-btn-nav, .lp-mobile-menu .lp-btn-ghost{display:flex !important}
        
        .lp-mobile-link{display:flex;align-items:center;gap:16px;padding:12px 16px;border-radius:12px;color:var(--brown);text-decoration:none;font-size:15px;font-weight:700;transition:all 0.2s ease}
        .lp-mobile-link i{width:36px;height:36px;border-radius:10px;background:var(--accent-light);display:flex;align-items:center;justify-content:center;color:var(--accent);flex-shrink:0}
        .lp-mobile-link:hover{background:var(--accent-light)}
        
        .lp-mobile-overlay{position:fixed;inset:0;background:rgba(61,31,13,0.4);backdrop-filter:blur(4px);z-index:1998;opacity:0;pointer-events:none;visibility:hidden;transition:0.4s ease}
        .lp-mobile-overlay.active{opacity:1;pointer-events:all;visibility:visible}

        .lp-hero{min-height:92vh;padding:120px 6% 60px;display:flex;flex-direction:column;align-items:center;text-align:center;position:relative;overflow:hidden; background-image: linear-gradient(to bottom, rgba(26,15,8,0.4), rgba(26,15,8,0.7)); background-size: cover; background-position: center; background-attachment: fixed;}
        .lp-hero-badge{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);color:rgba(255,255,255,0.8);font-size:11px;font-weight:600;padding:8px 20px;border-radius:24px;margin-bottom:24px;letter-spacing:.05em;text-transform:uppercase;backdrop-filter:blur(10px);line-height:1.4}
        .lp-hero h1{font-family:var(--sans);font-size:clamp(48px,8vw,80px);font-weight:800;line-height:0.98;color:#fff;max-width:960px;margin-bottom:28px;letter-spacing:-0.04em}
        .lp-hero h1 em{font-style:italic;color:#FDE68A;font-weight:400;font-family:serif}
        .lp-hero-sub{font-size:clamp(16px,2.2vw,20px);color:rgba(255,255,255,0.9);max-width:700px;margin-bottom:48px;font-weight:500;line-height:1.45}
        .lp-hero-cta{display:flex;gap:16px;align-items:center;justify-content:center;margin-bottom:40px}
        .lp-hero-login{font-size:14px;color:rgba(255,255,255,0.7);font-weight:600}
        .lp-hero-login a{color:#fff;font-weight:800;text-decoration:none;border-bottom:1px solid #fff}
        
        .lp-btn-hero{background:var(--accent);color:#fff;padding:20px 48px;border-radius:20px;font-size:18px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:12px;box-shadow:0 15px 45px rgba(196,98,42,0.4);transition:all .3s ease;text-decoration:none;position:relative;z-index:5}
        .lp-btn-hero:hover{background:#A65324;transform:translateY(-3px);box-shadow:0 25px 65px rgba(196,98,42,0.5)}
        
        .lp-btn-outline{height:50px;font-size:15px;font-weight:700;background:#fff;color:var(--brown);text-decoration:none;border:2px solid var(--cream-border);padding:0 32px;border-radius:14px;transition:all 0.2s;display:flex;align-items:center;justify-content:center}
        .lp-btn-outline:hover{border-color:var(--brown);background:var(--cream-dark);transform:translateY(-2px)}

        .lp-hero-note{
          margin-top: auto; 
          background: rgba(255,255,255,0.05); 
          backdrop-filter: blur(20px); 
          border: 1px solid rgba(255,255,255,0.1);
          padding: 24px 48px; 
          border-radius: 32px; 
          display:flex; 
          gap:48px; 
          flex-wrap:wrap; 
          justify-content:center;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          animation: lp-slide-up 1s ease-out;
        }
        @keyframes lp-slide-up {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .lp-trust-chip{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:700;color:rgba(255,255,255,0.85)}
        .lp-trust-chip.highlight{color:#6EE7B7}
        .lp-trust-chip i{display:flex;align-items:center}
        
        .lp-stats{background:var(--brown);padding:48px 6%;display:flex;justify-content:center;gap:80px;flex-wrap:wrap;border-radius:40px 40px 0 0;margin-top:-40px;position:relative;z-index:10}
        .lp-stat{text-align:center}
        .lp-stat-num{font-family:var(--sans);font-size:40px;color:#fff;line-height:1;margin-bottom:8px;font-weight:800;letter-spacing:-0.02em}
        .lp-stat-label{font-size:14px;color:rgba(255,255,255,0.5);font-weight:600;letter-spacing:0.02em}

        .lp-section{padding:120px 6%; position:relative; overflow-x:hidden}
        .lp-section.lp-bg-dark{background:var(--cream-dark)}
        .lp-inner{max-width:1100px;margin:0 auto;display:flex;flex-direction:column;align-items:center;text-align:center}
        .lp-label{font-size:13px;font-weight:800;letter-spacing:.15em;color:var(--accent);text-transform:uppercase;margin-bottom:20px;display:flex;align-items:center;gap:12px}
        .lp-label::before, .lp-label::after{content:'';width:20px;height:1px;background:rgba(196,98,42,0.2)}
        .lp-title{font-family:var(--sans);font-size:clamp(32px,5.5vw,52px);font-weight:800;line-height:1.05;color:var(--brown);margin-bottom:24px;letter-spacing:-0.03em}
        .lp-title em{font-style:italic;color:var(--accent);font-weight:400;font-family:serif}
        .lp-sub{font-size:18px;color:var(--text-muted);max-width:600px;line-height:1.45;font-weight:500;margin-bottom:32px}
        .lp-sub.lp-mb-xl{margin-bottom:56px}

        /* Segmentasi */
        .lp-seg-tabs{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-bottom:48px}
        .lp-seg-tab{padding:10px 24px;border-radius:24px;font-size:14px;font-weight:700;cursor:pointer;border:1.5px solid var(--cream-border);background:#fff;color:var(--text-muted);transition:all .3s cubic-bezier(0.4, 0, 0.2, 1);outline:none}
        .lp-seg-tab:hover{border-color:var(--accent);color:var(--brown)}
        .lp-seg-tab.active{background:var(--brown);color:#fff;border-color:var(--brown);box-shadow:0 8px 20px rgba(61,31,13,0.2)}
        .lp-seg-content{display:none;width:100%;max-width:1050px;animation:lp-fade .4s ease-out}
        @keyframes lp-fade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        .lp-seg-content.active{display:grid;grid-template-columns:1fr 0.8fr;gap:24px;text-align:left}
        .lp-seg-left{padding:48px;background:#fff;border-radius:28px;border:1.5px solid var(--cream-border);box-shadow:0 10px 40px rgba(0,0,0,0.02)}
        .lp-seg-right{padding:44px;background:var(--cream-dark);border-radius:28px;display:flex;flex-direction:column;gap:20px;justify-content:center}
        .lp-seg-icon{width:56px;height:56px;background:var(--accent-light);border-radius:16px;display:flex;align-items:center;justify-content:center;margin-bottom:24px}
        .lp-seg-title{font-size:24px;font-weight:800;color:var(--brown);margin-bottom:12px}
        .lp-seg-desc{font-size:15px;color:var(--text-muted);line-height:1.7;margin-bottom:24px;font-weight:500}
        .lp-seg-feat{font-size:14px;font-weight:700;color:var(--brown);margin-bottom:10px;display:flex;gap:10px;align-items:center}

        /* Bento Features */
        .lp-bento{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:64px;width:100%;max-width:1100px}
        .lp-bcard{background:#fff;border-radius:28px;padding:40px;border:1.5px solid var(--cream-border);text-align:left;transition:all 0.3s cubic-bezier(0.4, 0, 0.2, 1);display:flex;flex-direction:column}
        .lp-bcard:hover{border-color:var(--accent);transform:translateY(-8px);box-shadow:0 30px 60px rgba(61,31,13,0.1)}
        .lp-bicon{width:56px;height:56px;background:var(--accent-light);border-radius:16px;display:flex;align-items:center;justify-content:center;margin-bottom:28px;color:var(--accent)}
        .lp-btitle{font-size:20px;font-weight:800;color:var(--brown);margin-bottom:12px;line-height:1.3}
        .lp-bdesc{font-size:15px;color:var(--text-muted);line-height:1.6;margin-bottom:24px;font-weight:500}
        .lp-blist{list-style:none;display:flex;flex-direction:column;gap:10px;margin-top:auto}
        .lp-blist li{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:var(--brown)}
        .lp-blist li.is-missing{opacity:.4;font-weight:500;text-decoration:line-through}
        .lp-bchips{display:flex;gap:8px;flex-wrap:wrap;margin-top:24px;padding-top:24px;border-top:1px solid var(--cream-border)}
        .lp-chip{font-size:11px;font-weight:800;padding:6px 12px;border-radius:20px;letter-spacing:0.02em}

        /* Dine-in (Cafe) */
        .lp-dinein-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:64px;margin-top:64px;align-items:center;text-align:left;width:100%;max-width:1100px}
        .lp-dinein-img{width:100%; border-radius:32px; box-shadow:0 30px 60px rgba(61,31,13,0.15); border:1px solid var(--cream-border)}
        .lp-dinein-steps-v2{display:flex; flex-direction:column; gap:16px}
        .lp-dinein-feat-card{display:flex; gap:16px; padding:20px; background:#fff; border-radius:20px; border:1.5px solid var(--cream-border); transition:all .3s ease}
        .lp-dinein-feat-card:hover{border-color:var(--accent); background:var(--accent-light)}
        .lp-dinein-ficon{width:44px;height:44px;border-radius:12px;background:var(--accent-light);display:flex;align-items:center;justify-content:center;color:var(--accent);flex-shrink:0}
        .lp-dinein-process-grid{display:grid; grid-template-columns:repeat(4, 1fr); gap:24px; margin-top:64px; width:100%; text-align:left}
        .lp-process-step-card{background:#fff;padding:28px;border-radius:24px;border:1.5px solid var(--cream-border);position:relative}
        .lp-step-num-badge{position:absolute;top:-12px;left:28px;width:28px;height:28px;background:var(--brown);color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px}
        .lp-step-icon-wrap{width:52px;height:52px;border-radius:14px;background:var(--cream);margin-bottom:20px;display:flex;align-items:center;justify-content:center;color:var(--brown)}
        .lp-feat-card-title{font-size:16px;font-weight:800;color:var(--brown)}

        /* Analytics */
        .lp-analytics-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;margin-top:52px;width:100%;max-width:960px;text-align:left}
        .lp-acard{background:#fff;border-radius:24px;padding:32px;border:1.5px solid var(--cream-border);transition:all .3s ease;display:flex;flex-direction:column}
        .lp-acard:hover{border-color:var(--accent);box-shadow:0 10px 30px rgba(0,0,0,0.04)}
        .lp-acard.wide{grid-column:span 2}
        .lp-analytics-header{display:flex;align-items:center;justify-content:space-between;gap:24px;margin-bottom:24px}
        .lp-analytics-label{font-size:12px;font-weight:800;color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px}
        .lp-analytics-value-group{display:flex;align-items:baseline;gap:12px}
        .lp-analytics-value{font-size:24px;font-weight:800;color:var(--brown)}
        .lp-analytics-trend{font-size:12px;font-weight:800;color:var(--green);padding:4px 10px;background:var(--green-light);border-radius:20px}
        .lp-analytics-meta{display:flex;align-items:center;gap:12px;font-size:13px;font-weight:600;color:var(--text-muted)}
        .lp-analytics-meta-sep{width:4px;height:4px;background:var(--cream-border);border-radius:50%}
        .lp-acard-icon{width:48px;height:48px;border-radius:14px;background:var(--accent-light);display:flex;align-items:center;justify-content:center;margin-bottom:20px;color:var(--accent)}
        .lp-acard-title{font-size:17px;font-weight:800;color:var(--brown);margin-bottom:10px}
        .lp-acard-desc{font-size:14px;color:var(--text-muted);line-height:1.6;font-weight:500}
        .lp-chart-mock{background:var(--cream);border-radius:16px;padding:24px;margin-top:auto;height:120px;display:flex;align-items:flex-end;gap:8px}
        .lp-bar{background:var(--accent);border-radius:6px 6px 0 0;flex:1;opacity:0.6;transition:all .3s}
        .lp-acard:hover .lp-bar{opacity:1}

        /* Staff & Cabang */
        .lp-staff-grid{display:grid;grid-template-columns:1fr 1fr;gap:48px;margin-top:64px;width:100%;max-width:1050px;align-items:start;text-align:left}
        .lp-role-cards{display:flex;flex-direction:column;gap:12px}
        .lp-role-card, .lp-branch-card{background:#fff;border:1.5px solid var(--cream-border);border-radius:24px;padding:20px 24px;display:flex;align-items:center;gap:20px;transition:all 0.3s cubic-bezier(0.4, 0, 0.2, 1);box-shadow:0 4px 12px rgba(0,0,0,0.02)}
        .lp-role-card:hover, .lp-branch-card:hover{border-color:var(--accent);transform:translateY(-4px);box-shadow:0 20px 40px rgba(196,98,42,0.08)}
        .lp-badge-role{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;flex-shrink:0}
        .lp-role-name{font-size:15px;font-weight:800;color:var(--brown);margin-bottom:4px}
        .lp-role-desc{font-size:13px;color:var(--text-muted);font-weight:500;line-height:1.4}
        .lp-branch-status{font-size:11px;font-weight:800;background:#ECFDF5;color:#10B981;padding:6px 14px;border-radius:30px;letter-spacing:0.02em}

        /* Kompetitor */
        .lp-comp-wrap{width:100%;max-width:960px;margin-top:72px;overflow:hidden;padding-bottom:20px}
        .lp-comp-table{width:100%;border-collapse:separate;border-spacing:0;text-align:center;font-size:14px;background:#fff;border-radius:24px;border:1.5px solid var(--cream-border);overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,0.02)}
        .lp-comp-table th{padding:24px 20px;font-weight:800;font-size:12px;color:var(--text-muted);letter-spacing:.1em;text-transform:uppercase;background:var(--cream)}
        .lp-comp-table th.highlight{color:var(--accent);font-size:18px;background:#fff}
        .lp-comp-table td{padding:18px 20px;border-bottom:1px solid var(--cream-border);color:var(--text-muted);font-weight:500}
        .lp-comp-table tr:last-child td{border-bottom:none}
        .lp-comp-table td.feature-name{text-align:left;font-weight:700;color:var(--brown);padding-left:32px}
        .lp-comp-table td.highlight{background:rgba(196,98,42,0.02);font-weight:700;color:var(--brown)}
        .lp-comp-yes{color:var(--green);font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;gap:6px}

        @media(max-width:768px){
          .lp-comp-table, .lp-comp-table thead, .lp-comp-table tbody, .lp-comp-table th, .lp-comp-table td, .lp-comp-table tr{display:block}
          .lp-comp-table thead{display:none}
          .lp-comp-table tr{margin-bottom:32px;border:1.5px solid var(--cream-border);border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 10px 25px rgba(61,31,13,0.05)}
          .lp-comp-table td{text-align:right;padding:16px 20px;position:relative;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--cream-border)}
          .lp-mobile-label{display:flex;align-items:center;gap:8px;font-weight:800;font-size:11px;text-transform:uppercase;color:var(--text-muted);text-align:left}
          .lp-comp-val{flex:1;text-align:right}
          .lp-comp-table td.feature-name{display:block;text-align:center;background:var(--cream);padding:12px;font-size:15px;color:var(--brown);font-weight:800}
          .lp-comp-table td.highlight{background:rgba(196,98,42,0.08);color:var(--accent)}
          .lp-comp-table td:last-child{border-bottom:none}
        }
        
        .lp-mobile-label { display: none; }
        @media(max-width:768px) {
          .lp-mobile-label { display: flex; }
        }

        /* Scarcity Card */
        .lp-scarcity-card{background:#FFF9F5;border:2px dashed var(--accent);border-radius:32px;padding:48px 32px;margin:80px auto 40px;width:100%;max-width:900px;text-align:center;box-shadow:inset 0 0 40px rgba(196,98,42,0.02)}
        .lp-sc-title{font-family:var(--sans);font-size:28px;font-weight:800;color:var(--brown);margin-bottom:16px;letter-spacing:-0.02em}
        .lp-sc-sub{font-size:15px;color:var(--text-muted);line-height:1.6;margin-bottom:24px}
        .lp-sc-progress-wrap{width:100%;max-width:540px;background:rgba(196,98,42,0.1);height:16px;border-radius:20px;margin:32px auto 20px;overflow:hidden;position:relative;border:4px solid rgba(255,255,255,0.5)}
        .lp-sc-progress-bar{height:100%;background:linear-gradient(90deg, var(--accent), #E48A55);border-radius:20px;width:100%;transition:width 1.5s ease-in-out}
        .lp-sc-label{font-size:13px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:0.05em}

        /* Pricing Card Improvements */
        .lp-pricing{display:flex;flex-wrap:wrap;justify-content:center;gap:24px;margin:72px auto 0;width:100%;max-width:1200px;text-align:left}
        .lp-pricing > .lp-pcard{flex:1;min-width:320px;max-width:380px}
        .lp-pcard{background:#fff;border:1.5px solid var(--cream-border);border-radius:28px;padding:36px;position:relative;display:flex;flex-direction:column;transition:all 0.3s ease;height:100%;text-align:left}
        .lp-pcard:hover{box-shadow:0 16px 40px rgba(0,0,0,0.06);transform:translateY(-8px)}
        .lp-pcard.featured{border-color:var(--accent);box-shadow:0 20px 50px rgba(196,98,42,0.12);z-index:5}
        .lp-pcard.is-lifetime{grid-column:span 3; height: auto; background:var(--brown); color:#fff; border-color:rgba(255,255,255,0.1); padding: 48px; display: flex; align-items: center;}
        .lp-pcard.is-lifetime .lp-pcard-inner{flex-direction:row; align-items:center; justify-content: space-between; gap:64px; width: 100%; display: flex}
        .lp-pcard.is-lifetime .lp-plan-info{flex: 1.6; width: auto !important; gap: 16px; display: flex; flex-direction: column; align-items: flex-start}
        .lp-pcard.is-lifetime .lp-plan-meta{flex: 1; width: auto !important; margin-top: 0; align-items: flex-start; justify-content: center; gap: 20px; display: flex; flex-direction: column}
        .lp-pcard.is-lifetime .lp-plan-title{min-height:0; display: block; color: #fff}
        .lp-pcard.is-lifetime .lp-plan-price{color: #fff}
        .lp-pcard.is-lifetime .lp-plan-desc{color:rgba(255,255,255,0.7); margin-bottom: 0; line-height: 1.6; font-size: 15px; min-height: 0}
        .lp-pcard.is-lifetime .lp-plan-icon{background:rgba(255,255,255,0.05);border-color:rgba(255,255,255,0.1); width: 60px; height: 60px;}
        .lp-pcard.is-lifetime .lp-currency, .lp-pcard.is-lifetime .lp-plan-price span{color:rgba(255,255,255,0.6)}
        .lp-pcard.is-lifetime .lp-plan-details{width: 100%}
        @media(max-width:1024px){
          .lp-pcard.is-lifetime{grid-column:span 1; padding: 40px 24px}
          .lp-pcard.is-lifetime .lp-pcard-inner{flex-direction:column; align-items:center; text-align:center !important; gap:32px}
          .lp-pcard.is-lifetime .lp-plan-info{align-items:center}
          .lp-pcard.is-lifetime .lp-plan-info > *, .lp-pcard.is-lifetime .lp-plan-details > * { text-align: center }
          .lp-pcard.is-lifetime .lp-plan-meta{width: 100% !important; align-items: center}
          .lp-pcard.is-lifetime .lp-plan-price{justify-content: center !important}
        }
        .lp-pbadge{position:absolute;top:0;right:0;background:var(--accent);color:#fff;font-size:10px;font-weight:900;padding:6px 16px;border-radius:0 0 0 16px;white-space:nowrap;letter-spacing:.05em}
        .lp-plan-info{display:flex;flex-direction:column;gap:12px;width:100%}
        .lp-plan-icon{width:56px;height:56px;border-radius:18px;display:flex;align-items:center;justify-content:center;border:1px solid var(--cream-border);background:#FAFAF9;flex-shrink:0}
        .lp-plan-title{font-size:24px;font-weight:800;color:var(--brown);margin:0 0 4px;letter-spacing:-0.02em;line-height:1.2;min-height:58px;display:flex;align-items:flex-end}
        .lp-plan-desc{font-size:14px;color:var(--text-muted);font-weight:500;line-height:1.6;min-height:45px}
        .lp-plan-meta{display:flex;flex-direction:column;gap:24px;width:100%;margin-top:auto}
        .lp-plan-price{font-family:var(--sans);font-size:36px;font-weight:800;color:var(--brown);line-height:1;letter-spacing:-0.03em;display:flex;align-items:baseline;justify-content: inherit;gap:4px;flex-wrap:wrap}
        .lp-currency{font-size:16px;font-weight:700;opacity:0.8}
        .lp-plan-price span{font-size:14px;font-weight:700;color:var(--text-muted)}
        .lp-plan-cta{display:flex;align-items:center;justify-content:center;padding:16px 24px;border-radius:16px;font-weight:800;font-size:15px;line-height:1.3;text-decoration:none;transition:all 0.3s ease;width:100%;letter-spacing:0.01em;text-align:center;min-height:56px;position:relative;z-index:10}
        .lp-plan-cta.solid{background:var(--accent);color:#fff;box-shadow:0 8px 24px rgba(196,98,42,0.2)}
        .lp-plan-cta.solid:hover{background:#A65324;transform:translateY(-2px)}
        .lp-pcard.is-lifetime .lp-plan-cta.solid{background:#fff;color:var(--brown)}
        .lp-plan-cta.outline{background:transparent;border:2px solid var(--cream-border);color:var(--brown)}
        .lp-plan-cta.outline:hover{border-color:var(--brown);background:var(--accent-light)}
        .lp-card-divider{width:100%;height:1px;background:var(--cream-border);margin:8px 0}
        .lp-divider-light{background:rgba(255,255,255,0.1)}


        /* FAQ */
        .lp-faq-list{margin-top:64px;width:100%;max-width:850px;display:flex;flex-direction:column;gap:16px;text-align:left}
        .lp-faq-item{background:#fff;border-radius:20px;border:1.5px solid var(--cream-border);transition:all 0.3s ease;overflow:hidden}
        .lp-faq-q{padding:24px 32px;font-weight:800;color:var(--brown);cursor:pointer;position:relative;display:flex;justify-content:space-between;align-items:center;font-size:16px;background:#fff}
        .lp-faq-q::after{content:'+';font-size:24px;color:var(--accent);transition:0.3s}
        .lp-faq-item.open{border-color:var(--accent);box-shadow:0 10px 30px rgba(196,98,42,0.06)}
        .lp-faq-item.open .lp-faq-q::after{content:'-';transform:rotate(180deg)}
        .lp-faq-a{max-height:0;overflow:hidden;transition:0.3s ease-out;padding:0 32px;color:var(--text-muted);font-size:15px;line-height:1.7;font-weight:500}
        .lp-faq-item.open .lp-faq-a{max-height:300px;padding-bottom:32px}

        /* Testimonials */
        .lp-testi{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:72px;width:100%;max-width:1100px;text-align:left}
        .lp-tcard{background:#fff;border-radius:28px;padding:40px;border:1.5px solid var(--cream-border);display:flex;flex-direction:column;gap:20px;transition:all .3s ease}
        .lp-tcard:hover{transform:translateY(-8px);border-color:var(--accent)}
        .lp-tstars{color:#F59E0B;letter-spacing:2px;font-size:14px}
        .lp-tquote{font-size:16px;color:var(--brown);line-height:1.7;font-weight:600;font-style:italic}
        .lp-tauthor{display:flex;align-items:center;gap:16px;margin-top:auto}
        .lp-tavatar{width:52px;height:52px;border-radius:50%;background:var(--accent-light);display:flex;align-items:center;justify-content:center;font-weight:800;color:var(--accent);font-size:18px;overflow:hidden;flex-shrink:0}
        .lp-tname{font-size:15px;font-weight:800;color:var(--brown)}
        .lp-tbiz{font-size:13px;color:var(--text-muted);font-weight:500}

        /* Final CTA */
        .lp-cta-final{background:var(--brown);padding:120px 6%;text-align:center;color:#fff;display:flex;flex-direction:column;align-items:center;gap:32px;position:relative;z-index:5}
        .lp-cta-final::before{content:'';position:absolute;top:0;left:0;right:0;bottom:0;background:radial-gradient(circle at center, rgba(196,98,42,0.1) 0%, transparent 70%);pointer-events:none}
        .lp-cta-final .lp-title{color:#fff}
        .lp-cta-final .lp-sub{color:rgba(255,255,255,0.7);max-width:600px}
        .lp-cta-note{font-size:14px;color:rgba(255,255,255,0.5);font-weight:500}
        .lp-cta-note a{color:#fff;font-weight:700;text-decoration:none;border-bottom:1px solid rgba(255,255,255,0.3)}

        /* Animations */
        .reveal{opacity:0;transform:translateY(30px);transition:all 0.8s cubic-bezier(0.4, 0, 0.2, 1);pointer-events:none}
        .reveal.active{opacity:1;transform:translateY(0);pointer-events:auto}

        .lp-scroll-hint { display: none }

        @media(max-width:1024px){
          .lp-staff-grid, .lp-footer-grid, .lp-dinein-grid{grid-template-columns:1fr}
          /* Slider Sections */
          .lp-pricing, .lp-testi, .lp-analytics-grid, .lp-bento, .lp-dinein-process-grid, .lp-comp-tbody {
            display: flex !important;
            flex-wrap: nowrap !important;
            justify-content: flex-start !important;
            overflow-x: auto !important;
            scroll-snap-type: x mandatory;
            gap: 16px !important;
            margin: 0 -24px !important;
            padding: 20px 24px 20px !important;
            scroll-padding: 24px;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
          .lp-pricing::-webkit-scrollbar, .lp-testi::-webkit-scrollbar, .lp-analytics-grid::-webkit-scrollbar, .lp-bento::-webkit-scrollbar, .lp-dinein-process-grid::-webkit-scrollbar, .lp-comp-tbody::-webkit-scrollbar { display: none; }
          
          .lp-pricing > *, .lp-testi > *, .lp-analytics-grid > *, .lp-bento > *, .lp-dinein-process-grid > *, .lp-comp-tbody > * {
            flex: 0 0 82% !important;
            min-width: 280px;
            scroll-snap-align: start;
            scroll-snap-stop: always;
            height: auto !important;
          }
          .lp-pricing > *:hover, .lp-testi > *:hover, .lp-analytics-grid > *:hover, .lp-bento > *:hover, .lp-dinein-process-grid > *:hover, .lp-comp-tbody > *:hover {
            transform: none !important;
          }

          .lp-scroll-hint {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-top: 12px;
            opacity: 0.6;
          }
          .lp-scroll-dot-pill {
            width: 40px;
            height: 4px;
            background: var(--cream-border);
            border-radius: 4px;
            position: relative;
            overflow: hidden;
          }
          .lp-scroll-dot-pill::after {
            content: '';
            position: absolute;
            left: 0;
            top: 0;
            height: 100%;
            width: 30%;
            background: var(--brown);
            border-radius: 4px;
            animation: lp-scroll-pulse 2s infinite ease-in-out;
          }
          @keyframes lp-scroll-pulse {
            0% { transform: translateX(-10%); }
            50% { transform: translateX(250%); }
            100% { transform: translateX(-10%); }
          }
          .lp-scroll-text { font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.1em; }
          
          .lp-acard.wide{grid-column: span 1; width: 100%}
          .lp-seg-content.active{grid-template-columns:1fr}
          .lp-comp-wrap{margin-left:-24px;width:calc(100% + 48px);padding-left:24px}
          .lp-analytics-header{flex-direction:column;align-items:flex-start;gap:16px}
          .lp-analytics-value-group{flex-wrap:wrap;gap:8px}
          .lp-analytics-meta{flex-wrap:wrap;gap:8px;font-size:13px}
          .lp-analytics-meta-sep{display:none}
          .lp-footer{padding:60px 24px; text-align:left}
          .lp-footer-grid{gap:40px}
        }

        @media(max-width:768px){
          .lp-hero{padding:140px 24px 80px}
          .lp-hero h1{font-size:36px}
          .lp-hero-note{padding:20px; gap:20px; border-radius:24px; width:100%; max-width:320px; margin-inline:auto}
          .lp-trust-chip{font-size:12px; gap:8px}
          .lp-stats{gap:40px;padding:60px 24px}
          .lp-stat-num{font-size:32px}
          .lp-nav{padding:0 20px}
          .lp-nav-links, .lp-btn-ghost, .lp-btn-nav{display:none}
          .lp-menu-toggle{display:flex}
          .lp-scarcity-card{padding:32px 20px; border-radius:24px}
          .lp-sc-title{font-size:22px}
          .lp-int-grid{gap:24px}
        }

        /* Integrations */
        .lp-integrations{padding: 40px 6% 80px; background: var(--cream)}
        .lp-int-grid{display: flex; flex-wrap: wrap; justify-content: center; gap: 48px; margin-top: 12px}
        .lp-int-item{display: flex; align-items: center; gap: 12px; font-size: 15px; font-weight: 700; color: var(--text-muted); opacity: 0.7; transition: all 0.3s ease; white-space: nowrap}
        .lp-int-item:hover{opacity: 1; color: var(--brown); transform: translateY(-2px)}

        /* See More Features */
        .lp-blist.truncated li:nth-child(n+7) { display: none; }
        .lp-see-more-btn {
          display: block;
          width: 100%;
          padding: 10px;
          background: var(--cream);
          border: 1.5px solid var(--cream-border);
          border-radius: 12px;
          color: var(--brown);
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          margin-top: 16px;
          text-align: center;
          transition: all 0.3s ease;
          outline: none;
        }
        .lp-see-more-btn:hover { background: var(--accent-light); color: var(--accent); border-color: var(--accent); }
        
        /* Cara Kerja Animation Grid */
        .lp-how-grid { display: flex; align-items: flex-start; justify-content: center; max-width: 900px; margin: 0 auto; padding-top: 40px; }
        .lp-how-item { flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; z-index: 2; position: relative; }
        .lp-how-icon { width: 80px; height: 80px; border-radius: 24px; display: flex; align-items: center; justify-content: center; margin-bottom: 24px; transition: transform 0.3s ease; }
        .lp-how-item:hover .lp-how-icon { transform: translateY(-4px) scale(1.05); }
        .lp-how-text h3 { font-size: 18px; font-weight: 800; color: var(--brown); margin-bottom: 8px; }
        .lp-how-text p { font-size: 14px; color: var(--text-muted); font-weight: 500; line-height: 1.5; max-width: 220px; }
        .lp-how-connector { flex: 0.8; height: 80px; display: flex; align-items: center; position: relative; margin: 0 -24px; z-index: 1; }
        .lp-how-line { width: 100%; border-top: 2px dashed var(--cream-border); position: relative; }
        .lp-how-dot { position: absolute; top: 50%; left: 0; width: 10px; height: 10px; border-radius: 50%; transform: translateY(-50%); }
        
        .lp-how-dot.dot-1 { animation: moveDot1 4s infinite linear; }
        .lp-how-dot.dot-2 { animation: moveDot2 4s infinite linear; }

        @keyframes moveDot1 {
          0%, 10% { left: 0%; opacity: 0; }
          15% { opacity: 1; }
          45% { opacity: 1; }
          50%, 100% { left: 100%; opacity: 0; }
        }
        @keyframes moveDot2 {
          0%, 50% { left: 0%; opacity: 0; }
          55% { opacity: 1; }
          95% { opacity: 1; }
          100% { left: 100%; opacity: 0; }
        }

        @media(max-width: 768px) {
          .lp-how-grid { flex-direction: column; align-items: center; gap: 40px; padding-top: 20px; }
          .lp-how-connector { display: none; }
          .lp-how-item { max-width: 280px; }
        }

        /* Floating WhatsApp Desktop */
        .lp-floating-wa {
          position: fixed;
          bottom: 80px;
          right: 32px;
          width: 60px;
          height: 60px;
          background-color: #25D366;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 10px 24px rgba(37,211,102,0.3);
          z-index: 100;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          text-decoration: none;
        }
        .lp-floating-wa:hover {
          transform: translateY(-4px) scale(1.05);
          box-shadow: 0 14px 28px rgba(37,211,102,0.4);
        }
        @media(max-width: 1024px) {
          .lp-floating-wa {
            display: none !important;
          }
        }
`

export default async function LandingPage() {
  let isLoggedIn = false;
  let isAdmin = false;
  let plansData: any[] = [];
  let featuresData: any[] = [];
  let scarcity: any = {
    total_slots: 100,
    remaining_slots: 8,
    show_banner: true,
    banner_text: 'Promo Launch: Sisa {remaining} Slot "Gratis Selamanya". Harga akan naik setelah {total} pendaftar.'
  };

  try {
    const user = await getUser();
    if (user) {
      isLoggedIn = true;
      const { rows: adminRows } = await db.query(
        'SELECT id FROM public.super_admins WHERE user_id = $1 LIMIT 1',
        [user.userId]
      );
      isAdmin = adminRows.length > 0;
    }
    
    const [plansRes, featuresRes, scarcityRes] = await Promise.all([
      db.query('SELECT * FROM public.plans ORDER BY sort_order ASC'),
      db.query('SELECT * FROM public.plan_features ORDER BY plan_name ASC'),
      db.query("SELECT value FROM public.platform_settings WHERE key = 'landing_scarcity' LIMIT 1")
    ]);
    
    plansData = plansRes.rows || [];
    featuresData = featuresRes.rows || [];
    if (scarcityRes.rows.length > 0 && scarcityRes.rows[0].value) {
      scarcity = scarcityRes.rows[0].value;
    }
  } catch (err) {
    console.error('Data fetch error:', err);
  }

  // Format banner text
  const formattedBannerText = (scarcity.banner_text || '')
    .replace('{total}', scarcity.total_slots.toString())
    .replace('{remaining}', scarcity.remaining_slots.toString());

  const scarcityFilledCount = scarcity.total_slots - scarcity.remaining_slots;
  const scarcityProgressPercent = (scarcityFilledCount / scarcity.total_slots) * 100;

  const plans = (plansData || []).map((plan: any, index: number) => {
    const isLifetime = plan.name === 'enterprise';
    
    let planDesc = plan.description;
    if (!planDesc) {
      if (isLifetime) {
        planDesc = 'Bayar sekali, miliki semua fitur Pro selamanya tanpa biaya bulanan. Eksklusif untuk pendukung awal Maret.';
      } else {
        planDesc = TIER_DESCRIPTIONS[index] || 'Cocok untuk kebutuhan bisnis Anda';
      }
    }

    const planFeatures = (featuresData || []).filter((f: any) => f.plan_name === plan.name);
    
    const enrichedItems = MASTER_FEATURE_ORDER.map(key => {
      let included = false;
      let label = FEATURE_DISPLAY_MAP[key] || key; 

      if (key === 'max_products') {
        label = `${label} (${plan.max_products || 'Unlimited'})`;
        included = true;
      } else if (key === 'max_orders_per_month') {
        label = `${label} (${plan.max_orders_per_month || 'Unlimited'})`;
        included = true;
      } else {
        const matched = planFeatures.find(pf => pf.feature_key === key);
        if (matched && matched.enabled) included = true;
      }

      return { key, label, included };
    }).sort((a, b) => (b.included ? 1 : 0) - (a.included ? 1 : 0));

    return { ...plan, description: planDesc, enrichedItems };
  });

  return (
    <div className="lp-root-container" style={{ paddingBottom: '60px' }}>
      <style dangerouslySetInnerHTML={{ __html: LP_CSS }} />
      <div className="lp-header-fixed">
        <nav id="lp-nav" className="lp-nav">
          <Link href="/" className="lp-logo">
            <img src="/logo_maret.svg" alt="Maret" />
          </Link>
          <div className="lp-nav-links">
            <a href="#fitur">Fitur</a>
            <a href="#harga">Harga</a>
            <a href="#cara-kerja">Cara Kerja</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="lp-nav-actions">
            {isLoggedIn ? (
              <div className="flex items-center gap-3">
                <LogoutButton />
                <Link href={isAdmin ? "/admin" : "/dashboard"} className="lp-btn-nav flex items-center gap-2">
                  Dashboard <DuoIcon name="ArrowRight" size={16} color="#fff" />
                </Link>
              </div>
            ) : (
              <>
                <Link href="/login" className="lp-btn-ghost">Masuk</Link>
                <Link href="/register" className="lp-btn-nav flex items-center gap-2">Daftar Sekarang <DuoIcon name="ArrowRight" size={16} color="#fff" /></Link>
              </>
            )}
            <button id="lp-menu-btn" className="lp-menu-toggle">
              <DuoIcon name="Menu" size={26} color="var(--brown)" />
            </button>
          </div>
        </nav>
      </div>

      <section className="lp-hero">
        <div className="lp-hero-badge">
          Platform UMKM Indonesia <br/> Gratis untuk Mulai
        </div>
        <h1>Jualan Online &amp; Offline,<br/><em>dari Satu Tempat</em></h1>
        <p className="lp-hero-sub">Kasir digital, toko online, dan manajemen produk dalam satu dashboard. Tidak perlu skill teknis. Langsung pakai dalam 2 menit.</p>
        <div className="lp-hero-cta">
          <Link href="/register" className="lp-btn-hero">Mulai Gratis Sekarang <DuoIcon name="ArrowRight" size={18} color="#fff" /></Link>
        </div>
        <div className="lp-hero-login reveal">Sudah punya akun? <Link href="/login">Masuk</Link></div>
        
        <div className="lp-hero-note reveal">
          <div className="lp-trust-chip highlight">
            <i><DuoIcon name="ShieldCheck" size={18} /></i>
            Daftar Langsung Jualan 
          </div>
          <div className="lp-trust-chip">
            <i><DuoIcon name="Zap" size={18} color="#FDE68A" /></i>
            Setup 2 menit
          </div>
          <div className="lp-trust-chip">
            <i><DuoIcon name="Star" size={18} color="#FDE68A" /></i>
            Gratis Selamanya
          </div>
        </div>
      </section>

      <div className="lp-stats reveal">
        {[
          {n:'MIT',l:'Lisensi open-source'},
          {n:'Self-host',l:'Docker Compose + PostgreSQL'},
          {n:'Kasir + Toko',l:'Satu dashboard'},
          {n:'Gratis',l:'Tanpa biaya langganan'}
        ].map(s=>(
          <div key={s.l} className="lp-stat"><div className="lp-stat-num">{s.n}</div><div className="lp-stat-label">{s.l}</div></div>
        ))}
      </div>

      <section className="lp-section">
        <div className="lp-inner reveal">
          <div className="lp-label">Kenapa Maret?</div>
          <h2 className="lp-title">UMKM layak punya tools<br/>yang <em>proper</em></h2>
          <p className="lp-sub">Bukan aplikasi rumit yang perlu kursus. Bukan spreadsheet manual yang bikin pusing.</p>
          
          <div className="lp-seg-tabs" style={{marginTop: '48px'}}>
            {['cafe','fashion','furniture','frozen','digital'].map(id => (
              <button key={id} className={`lp-seg-tab ${id==='cafe'?'active':''}`} data-seg={id}>
                {id.charAt(0).toUpperCase() + id.slice(1).replace('frozen','Frozen Food').replace('digital','Produk Digital')}
              </button>
            ))}
          </div>

          <div className="lp-seg-content active" data-seg="cafe">
            <div className="lp-seg-left">
              <div className="lp-seg-icon"><DuoIcon name="Coffee" size={28} color="var(--brown)" /></div>
              <div className="lp-seg-title">Cafe & Restoran</div>
              <div className="lp-seg-desc">Kelola pesanan meja, takeaway, dan delivery sekaligus. Pelanggan scan QR meja, order sendiri tanpa antri.</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Dine-in QR per meja</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Kasir untuk takeaway & walk-in</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Notif WA saat pesanan masuk</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Laporan menu terlaris per jam</div>
            </div>
            <div className="lp-seg-right">
              <div className="lp-seg-icon" style={{background: 'var(--brown)', color: '#fff'}}><DuoIcon name="BarChart" size={28} color="#fff" /></div>
              <div className="lp-seg-title">Dapatkan Wawasan</div>
              <div className="lp-seg-desc">"Input produk satu-satu capek banget. Untungnya di Maret bisa import dari Excel dan manage ribuan item dengan rapi."</div>
            </div>
          </div>

          <div className="lp-seg-content" data-seg="fashion">
            <div className="lp-seg-left">
              <div className="lp-seg-icon"><DuoIcon name="Shirt" size={28} color="var(--brown)" /></div>
              <div className="lp-seg-title">Fashion & Clothing</div>
              <div className="lp-seg-desc">Stok ribuan SKU dengan variasi warna dan ukuran. Toko online tampil profesional dengan foto produk.</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Manajemen stok per variant</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Toko online dengan foto produk</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Ongkir otomatis JNE/J&T</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Alert stok menipis</div>
            </div>
            <div className="lp-seg-right">
              <div className="lp-seg-icon" style={{background: 'var(--brown)', color: '#fff'}}><DuoIcon name="Target" size={28} color="#fff" /></div>
              <div className="lp-seg-title">Stok Akurat</div>
              <div className="lp-seg-desc">"Input produk satu-satu capek banget. Untungnya di Maret bisa import dari Excel dan manage ribuan item dengan rapi."</div>
            </div>
          </div>

          <div className="lp-seg-content" data-seg="furniture">
            <div className="lp-seg-left">
              <div className="lp-seg-icon"><DuoIcon name="Home" size={28} color="var(--brown)" /></div>
              <div className="lp-seg-title">Furniture & Home</div>
              <div className="lp-seg-desc">Kelola barang besar dengan sistem pre-order atau stok terbatas. Kirim invoice profesional ke pelanggan.</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Sistem Pre-Order (PO)</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Invoice PDF otomatis</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Kelola supplier & restock</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Galeri produk HD</div>
            </div>
            <div className="lp-seg-right">
              <div className="lp-seg-icon" style={{background: 'var(--brown)', color: '#fff'}}><DuoIcon name="FileText" size={28} color="#fff" /></div>
              <div className="lp-seg-title">Bukan Sekedar Kasir</div>
              <div className="lp-seg-desc">"Untuk furniture, pelanggan sering tanya spesifikasi detail. Katalog Maret sangat membantu visualisasi ke pelanggan."</div>
            </div>
          </div>

          <div className="lp-seg-content" data-seg="frozen">
            <div className="lp-seg-left">
              <div className="lp-seg-icon"><DuoIcon name="Box" size={28} color="var(--brown)" /></div>
              <div className="lp-seg-title">Frozen Food</div>
              <div className="lp-seg-desc">Kelola stok barang masuk dan keluar dengan cepat. Peringatan stok minimum langsung di dashboard.</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Notif WA stok menipis</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Batch tracking (Expired)</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Integrasi Grab/Gojek</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Dashboard multi-cabang</div>
            </div>
            <div className="lp-seg-right">
              <div className="lp-seg-icon" style={{background: 'var(--brown)', color: '#fff'}}><DuoIcon name="Zap" size={28} color="#fff" /></div>
              <div className="lp-seg-title">Kecepatan Transaksi</div>
              <div className="lp-seg-desc">"Bisnis frozen food margin-nya tipis, jadi volume harus gede. Kasir Maret sangat responsif bantu tim kami transaksi ribuan kali sehari."</div>
            </div>
          </div>

          <div className="lp-seg-content" data-seg="digital">
            <div className="lp-seg-left">
              <div className="lp-seg-icon"><DuoIcon name="Smartphone" size={28} color="var(--brown)" /></div>
              <div className="lp-seg-title">Produk Digital</div>
              <div className="lp-seg-desc">Jualan voucher, pulsa, atau file digital. Pengiriman otomatis setelah pembayaran terverifikasi.</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Auto-send via Email/WA</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Link download aman</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Payment Gateway otomatis</div>
              <div className="lp-seg-feat"><DuoIcon name="CheckCircle" size={16} color="var(--green)" /> Redeem code system</div>
            </div>
            <div className="lp-seg-right">
              <div className="lp-seg-icon" style={{background: 'var(--brown)', color: '#fff'}}><DuoIcon name="Unlock" size={28} color="#fff" /></div>
              <div className="lp-seg-title">Automasi Penuh</div>
              <div className="lp-seg-desc">"Dulu harus kirim link manual di WA satu per satu. Sekarang pembeli bayar, link langsung terkirim otomatis. Berjalan 24 jam!"</div>
            </div>
          </div>
        </div>
      </section>

      <section id="fitur" className="lp-section reveal">
        <div className="lp-inner">
          <div className="lp-label">Fitur Lengkap</div>
          <h2 className="lp-title">Semua yang Anda butuhkan<br/>untuk <em>tumbuh</em></h2>
          <p className="lp-sub lp-mb-xl">Kelola bisnis modern<br/>tanpa kerumitan teknologi.</p>
          
          <ArcCarousel />
          
          <div className="lp-scroll-hint">
            <div className="lp-scroll-dot-pill" />
            <span className="lp-scroll-text">Geser Fitur</span>
          </div>
        </div>
      </section>

      <section className="lp-integrations reveal">
        <div className="lp-inner">
          <div style={{fontSize:'12px',fontWeight:800,color:'var(--text-muted)',textAlign:'center',marginBottom:'24px',letterSpacing:'.1em'}}>TERHUBUNG DENGAN EKOSISTEM DIGITAL</div>
          <div className="lp-int-grid">
            <div className="lp-int-item"><DuoIcon name="CreditCard" size={24} color="var(--accent)" /> Midtrans</div>
            <div className="lp-int-item"><DuoIcon name="Send" size={24} color="var(--accent)" /> Telegram</div>
            <div className="lp-int-item"><DuoIcon name="Smartphone" size={24} color="var(--accent)" /> WhatsApp</div>
            <div className="lp-int-item"><DuoIcon name="Truck" size={24} color="var(--accent)" /> JNE & J&T</div>
            <div className="lp-int-item"><DuoIcon name="Globe" size={24} color="var(--accent)" /> QRIS Nasional</div>
          </div>
        </div>
      </section>

      <section className="lp-section lp-bg-dark" id="cara-kerja">
        <div className="lp-inner reveal">
          <div className="lp-label">Cara Kerja</div>
          <h2 className="lp-title">Mulai Jualan dalam <em>3 Langkah Mudah</em></h2>
          <p className="lp-sub lp-mb-xl">Tidak perlu setting yang rumit, dari pendaftaran hingga transaksi hanya butuh hitungan menit.</p>

          <div className="lp-how-grid">
            {/* Step 1 */}
            <div className="lp-how-item">
              <div className="lp-how-icon" style={{ background: 'linear-gradient(135deg, #a88bec, #7e57c2)', boxShadow: '0 10px 20px rgba(126,87,194,0.3)' }}>
                <DuoIcon name="UserPlus" size={32} color="#fff" />
              </div>
              <div className="lp-how-text">
                <h3>Daftar Akun</h3>
                <p>Buat akun secara gratis. Tanpa syarat kartu kredit.</p>
              </div>
            </div>

            {/* Connector 1 */}
            <div className="lp-how-connector">
              <div className="lp-how-line"></div>
              <div className="lp-how-dot dot-1" style={{ backgroundColor: '#26c6da', boxShadow: '0 0 10px #26c6da, 0 0 20px #26c6da' }}></div>
            </div>

            {/* Step 2 */}
            <div className="lp-how-item">
              <div className="lp-how-icon" style={{ background: 'linear-gradient(135deg, #4dd0e1, #26c6da)', boxShadow: '0 10px 20px rgba(38,198,218,0.3)' }}>
                <DuoIcon name="Store" size={32} color="#fff" />
              </div>
              <div className="lp-how-text">
                <h3>Buat Toko & Produk</h3>
                <p>Isi nama toko dan tambah / import daftar produkmu.</p>
              </div>
            </div>

            {/* Connector 2 */}
            <div className="lp-how-connector">
              <div className="lp-how-line"></div>
              <div className="lp-how-dot dot-2" style={{ backgroundColor: '#ec407a', boxShadow: '0 0 10px #ec407a, 0 0 20px #ec407a' }}></div>
            </div>

            {/* Step 3 */}
            <div className="lp-how-item">
              <div className="lp-how-icon" style={{ background: 'linear-gradient(135deg, #f48fb1, #ec407a)', boxShadow: '0 10px 20px rgba(236,64,122,0.3)' }}>
                <DuoIcon name="Banknote" size={32} color="#fff" />
              </div>
              <div className="lp-how-text">
                <h3>Mulai Transaksi</h3>
                <p>Terima pesanan pertama dan catat penjualan harian.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section" id="dinein">
        <div className="lp-inner reveal">
          <div className="lp-label">Untuk Cafe & Restoran</div>
          <h2 className="lp-title">Pelanggan scan QR, <em>order sendiri</em></h2>
          <p className="lp-sub">Tidak perlu kasir keliling ambil pesanan. Pelanggan scan QR di meja, pilih menu, bayar sendiri.</p>

          <div className="lp-dinein-grid">
            <div>
              <img 
                src="/landing/premium-dinein.png" 
                alt="Fitur Order via QR Maret" 
                className="lp-dinein-img"
              />
            </div>
            <div>
              <div className="lp-dinein-header-block">
                <div style={{fontSize:'12px',fontWeight:800,color:'var(--accent)',marginBottom:'12px',letterSpacing:'.1em',textTransform:'uppercase'}}>Food & Beverage</div>
                <h3 style={{fontSize:'22px',fontWeight:800,color:'var(--brown)',marginBottom:'12px',lineHeight:'1.2'}}>
                  Hemat waktu staff, <span className="lp-accent" style={{color:'var(--accent)'}}>tingkatkan sales harian</span>
                </h3>
                <p style={{fontSize:'16px',color:'var(--text-muted)',fontWeight:500,lineHeight:'1.8'}}>
                  Pelanggan tidak perlu menunggu kasir. Cukup scan, pilih menu, dan bayar langsung dari meja.
                </p>
              </div>
              
              <div className="lp-dinein-steps-v2" style={{marginTop: '32px'}}>
                {[
                  {t: 'Auto-Print Dapur', d: 'Pesanan otomatis terkirim ke printer dapur.', i: 'Printer'},
                  {t: 'Integrasi Meja', d: 'Deteksi otomatis nomor meja pelanggan.', i: 'MapPin'},
                  {t: 'Visual Aesthetic', d: 'Tampilan menu foto HD yang menggugah selera.', i: 'Layout'}
                ].map((f, idx) => (
                  <div key={idx} className="lp-dinein-feat-card">
                    <div className="lp-dinein-ficon">
                      <DuoIcon name={f.i as any} size={24} />
                    </div>
                    <div>
                      <div className="lp-fs-16 lp-fw-800 lp-brown lp-mb-2" style={{fontSize:'16px',fontWeight:800,color:'var(--brown)',marginBottom:'2px'}}>{f.t}</div>
                      <div className="lp-fs-14 lp-text-muted lp-lh-1-4 lp-fw-500" style={{fontSize:'14px',color:'var(--text-muted)',lineHeight:'1.4',fontWeight:500}}>{f.d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{marginTop: '80px', textAlign: 'center'}}>
            <h3 style={{fontSize:'22px',fontWeight:800,color:'var(--brown)',marginBottom:'12px'}}>Alur Pemesanan Dine-in QR</h3>
            <p style={{fontSize:'15px',color:'var(--text-muted)',fontWeight:500,marginBottom:'32px'}}>Hanya 4 langkah mudah dari meja pelanggan hingga dapur.</p>
          </div>
          <div className="lp-dinein-process-grid">
            {[
              {n: '1', t: 'Pasang QR', d: 'Cetak dari dashboard', i: 'Printer'},
              {n: '2', t: 'Pelanggan Scan', d: 'Tanpa install aplikasi', i: 'QrCode'},
              {n: '3', t: 'Dapur Terima', d: 'Langsung proses masak', i: 'CookingPot'},
              {n: '4', t: 'Bayar Langsung', d: 'Otomatis via HP', i: 'Wallet'}
            ].map(s => (
              <div key={s.n} className="lp-process-step-card">
                <div className="lp-step-num-badge">{s.n}</div>
                <div className="lp-step-icon-wrap">
                  <DuoIcon name={s.i as any} size={28} />
                </div>
                <div>
                  <div className="lp-feat-card-title lp-mb-4" style={{marginBottom:'4px'}}>{s.t}</div>
                  <div className="lp-fs-14 lp-text-muted lp-lh-1-4 lp-fw-500" style={{fontSize:'14px',color:'var(--text-muted)',lineHeight:'1.4',fontWeight:500}}>{s.d}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="lp-scroll-hint">
            <div className="lp-scroll-dot-pill" />
            <span className="lp-scroll-text">Geser Langkah</span>
          </div>
        </div>
      </section>

      <section className="lp-section lp-bg-dark">
        <div className="lp-inner reveal">
          <div className="lp-label">Laporan & Analitik</div>
          <h2 className="lp-title">Tahu persis <em>produk mana</em> yang bikin untung</h2>
          <p className="lp-sub lp-mb-xl">Analitik cerdas untuk<br/>keputusan bisnis yang tepat.</p>

          <div className="lp-analytics-grid">
            <div className="lp-acard wide">
              <div className="lp-analytics-header">
                <div>
                  <div className="lp-analytics-label">Revenue 7 Hari</div>
                  <div className="lp-analytics-value-group">
                    <div className="lp-analytics-value"><span className="lp-currency">Rp</span> 4.280.000</div>
                    <div className="lp-analytics-trend"><DuoIcon name="TrendingUp" size={14} color="#16A34A" /> 18% <span style={{fontWeight:500, opacity:0.7, fontSize:'11px'}}>vs minggu lalu</span></div>
                  </div>
                </div>
                <div className="lp-analytics-meta">
                  <div>67 Transaksi</div>
                  <div className="lp-analytics-meta-sep" />
                  <div>AOV: Rp 63.880</div>
                </div>
              </div>
              <div className="lp-chart-mock">
                {[40,65,45,80,60,90,75].map((h, i) => (
                  <div key={i} className="lp-bar" style={{height:`${h}%`}} />
                ))}
              </div>
            </div>

            <div className="lp-acard">
              <div className="lp-acard-icon"><DuoIcon name="Award" size={20} color="var(--accent)" /></div>
              <div className="lp-acard-title">Produk Terlaris</div>
              <div className="lp-acard-desc">Lihat 10 produk dengan penjualan tertinggi. Tahu mana yang perlu diisi stok.</div>
            </div>

            <div className="lp-acard">
              <div className="lp-acard-icon"><DuoIcon name="Clock" size={20} color="var(--accent)" /></div>
              <div className="lp-acard-title">Jam Tersibuk</div>
              <div className="lp-acard-desc">Grafik pesanan per jam. Siapkan stok dan staff sebelum jam ramai.</div>
            </div>
          </div>
          <div className="lp-scroll-hint">
            <div className="lp-scroll-dot-pill" />
            <span className="lp-scroll-text">Geser Analitik</span>
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-inner reveal">
          <div className="lp-label">Tim & Cabang</div>
          <h2 className="lp-title">Bisnis makin besar? <em>Maret ikut scale</em></h2>
          <p className="lp-sub">Invite kasir, manager, dan staff gudang. Assign ke cabang masing-masing. Semua terkontrol dari satu dashboard.</p>

          <div className="lp-staff-grid">
            <div>
              <div style={{fontSize:'14px',fontWeight:600,color:'var(--brown)',marginBottom:'16px'}}>Atur hak akses setiap role</div>
              <div className="lp-role-cards">
                {[
                  {role:'Owner', desc:'Full akses semua fitur & laporan', color:'#F5EBE0', textColor:'#3D1F0D', badge:'Kamu'},
                  {role:'Manager', desc:'Kasir, pesanan, produk, analytics', color:'#D8F3DC', textColor:'#2D6A4F', badge:''},
                  {role:'Kasir', desc:'POS kasir + semua pesanan masuk', color:'#E6F1FB', textColor:'#185FA5', badge:''},
                  {role:'Gudang', desc:'Kelola produk & stok saja', color:'#F1EFE8', textColor:'#5F5E5A', badge:''},
                ].map(r => (
                  <div key={r.role} className="lp-role-card">
                    <div className="lp-badge-role" style={{background:r.color,color:r.textColor}}>{r.role[0]}</div>
                    <div>
                      <div className="lp-role-name" style={{fontSize: '14px', fontWeight: 800}}>{r.role}</div>
                      <div className="lp-role-desc" style={{fontSize: '13px', color: 'var(--text-muted)'}}>{r.desc}</div>
                    </div>
                    {r.badge && <span className="lp-branch-status" style={{marginLeft: 'auto', background:r.color,color:r.textColor, opacity: 0.8}}>{r.badge}</span>}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div style={{fontSize:'14px',fontWeight:600,color:'var(--brown)',marginBottom:'16px'}}>Kelola banyak cabang sekaligus</div>
              <div className="lp-role-cards">
                {[
                  {name:'Cabang Pusat', city:'Serang', staff:3, status:'Aktif'},
                  {name:'Cabang Kemang', city:'Jakarta', staff:2, status:'Aktif'},
                  {name:'Cabang Bandung', city:'Bandung', staff:1, status:'Aktif'},
                ].map((c, i) => (
                  <div key={i} className="lp-branch-card">
                    <div className="lp-segment-icon" style={{width: 44, height: 44, marginBottom: 0, borderRadius: 12, background:'var(--accent-light)', display:'flex', alignItems:'center', justifyContent:'center'}}>
                      <DuoIcon name="Home" size={20} color="var(--accent)" />
                    </div>
                    <div style={{flex:1}}>
                      <div className="lp-role-name" style={{fontSize: '14px', fontWeight: 800}}>{c.name}</div>
                      <div className="lp-role-desc" style={{fontSize: '13px', color: 'var(--text-muted)'}}>{c.city} | {c.staff} staff</div>
                    </div>
                    <span className="lp-branch-status">{c.status}</span>
                  </div>
                ))}
                <div className="lp-branch-card" style={{borderStyle:'dashed', background:'rgba(196,98,42,0.03)', opacity: 0.8}}>
                  <div style={{flex:1, textAlign:'center'}}>
                    <div style={{fontSize:'14px', fontWeight:700, color:'var(--accent)'}}>+ Cabang tambahan</div>
                    <div style={{fontSize:'12px', color:'var(--text-muted)'}}><span style={{fontSize:"10px", opacity: 0.8}}>Rp</span> 25.000/cabang/bulan</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section reveal">
        <div className="lp-inner">
          <div className="lp-label">Perbandingan Platform</div>
          <h2 className="lp-title">Maret vs <em>Brand Terkemuka</em></h2>
          <div className="lp-comp-wrap">
            <table className="lp-comp-table">
              <thead>
                <tr>
                  <th style={{textAlign:'left'}}>Fitur & Model</th>
                  <th>
                    <div style={{display:'flex', flexDirection:'column', alignItems:'center', gap:8}}>
                      <DuoIcon name="Book" size={24} color="var(--text-muted)" />
                      <div style={{fontSize:'12px',fontWeight:800}}>Cara Manual</div>
                    </div>
                  </th>
                  <th>
                    <div style={{display:'flex', flexDirection:'column', alignItems:'center', gap:8}}>
                      <span style={{fontWeight:700}}>POS A</span>
                      <div style={{fontSize:'12px',fontWeight:800}}>POS A</div>
                    </div>
                  </th>
                  <th>
                    <div style={{display:'flex', flexDirection:'column', alignItems:'center', gap:8}}>
                      <span style={{fontWeight:700}}>POS B</span>
                      <div style={{fontSize:'12px',fontWeight:800}}>POS B</div>
                    </div>
                  </th>
                  <th className="highlight" style={{verticalAlign:'middle'}}>
                    <div style={{display:'flex', alignItems:'center', justifyContent:'center', minHeight:'50px', padding:'8px 0'}}>
                      <img src="/logo_maret.svg" alt="Maret" style={{height:'28px', width:'auto', objectFit:'contain'}} />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="lp-comp-tbody">
                {[
                  {f:'Harga Mulai', m:'Gratis', mok:'Rp 299rb /bln', maj:'Rp 149rb /bln', p: 'Gratis'},
                  {f:'Model Biaya', m:'Waktu & Tenaga', mok:'Langganan', maj:'Langganan', p:'Akses Selamanya'},
                  {f:'Total Investasi', m:'Sangat Mahal', mok:'Mahal (Recurring)', maj:'Mahal (Recurring)', p:'Termurah (One-time)'},
                  {f:'Kepemilikan', m:'Manual', mok:'Sewa', maj:'Sewa', p:'Hak Milik Mutlak'},
                  {f:'Toko Online (Web)', m:'N/A', mok:'Add-on', maj:'Add-on', p:'Gratis Selamanya'},
                  {f:'Update & Mainten.', m:'Manual', mok:'Wajib Langganan', maj:'Wajib Langganan', p:'Gratis Selamanya'},
                  {f:'Multi Cabang', m:'Berantakan', mok:'Bayar /Cabang', maj:'Bayar /Cabang', p:'Unlimited (Pro)'},
                  {f:'Setup & Onboard.', m:'Sangat Lama', mok:'Butuh Training', maj:'Butuh Training', p:'Instan (2 Menit)'},
                  {f:'Sistem QRIS', m:'Foto Statis', mok:'Verifikasi Lama', maj:'Verifikasi Lama', p:'Otomatis & Instan'},
                  {f:'Dukungan', m:'N/A', mok:'Customer Service', maj:'Customer Service', p:'Founder Circle'},
                ].map(r=>(
                  <tr key={r.f}>
                    <td className="feature-name">{r.f}</td>
                    <td>
                      <div className="lp-mobile-label"><DuoIcon name="Book" size={16} color="var(--text-muted)" /> Cara Manual</div>
                      <span className="lp-comp-val">{r.m}</span>
                    </td>
                    <td>
                      <div className="lp-mobile-label">POS A</div>
                      <span className="lp-comp-val">{r.mok}</span>
                    </td>
                    <td>
                      <div className="lp-mobile-label">POS B</div>
                      <span className="lp-comp-val">{r.maj}</span>
                    </td>
                    <td className="highlight">
                      <div className="lp-mobile-label"><img src="/logo_maret.svg" alt="Maret" style={{height:22}} /></div>
                      <div className="lp-comp-val lp-comp-yes" style={{whiteSpace:'nowrap', justifyContent:'flex-end', gap: 6}}>
                        <DuoIcon name="Check" size={16} color="#16A34A" /> {r.p}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lp-scroll-hint">
            <div className="lp-scroll-dot-pill" />
            <span className="lp-scroll-text">Geser Perbandingan</span>
          </div>
        </div>
      </section>

      <section id="harga" className="lp-section">
        <div className="lp-inner reveal">
          <div className="lp-scarcity-card">
            <div className="lp-sc-title">Batch #1 Early Access Hampir Penuh!</div>
            <p className="lp-sc-sub">Kami membatasi akses Gratis Selamanya hanya untuk pendukung awal Maret. <br/>Saat kuota penuh, harga akan kembali ke tarif normal.</p>
            <div className="lp-sc-progress-wrap">
              <div className="lp-sc-progress-bar" style={{ width: `${scarcityProgressPercent}%` }}></div>
            </div>
            <div className="lp-sc-label">{scarcityFilledCount} dari {scarcity.total_slots} Slot Terisi</div>
          </div>

          <div className="lp-label">Harga Transparan</div>
          <h2 className="lp-title">Pilih paket yang <em>sesuai</em></h2>
          <p className="lp-sub">Mulai gratis hari ini. Upgrade saat bisnis Anda mulai meroket.</p>

          {(() => {
            const renderPlanCard = (p: any, renderExtraStyles = {}) => {
              const isLifetime = p.name === 'enterprise';
              const isFeatured = p.name === 'pro';
              
              return (
                <div 
                  key={p.name} 
                  className={`lp-pcard ${isFeatured ? 'featured' : ''} ${isLifetime ? 'is-lifetime' : ''}`}
                  style={renderExtraStyles}
                >
                  {isFeatured && <div className="lp-pbadge">PALING POPULER</div>}
                  {isLifetime && <div className="lp-pbadge">PENAWARAN TERBATAS</div>}
                  
                  <div className="lp-pcard-inner">
                    <div className="lp-plan-info">
                      <div className="lp-plan-icon" style={isLifetime ? {background:'rgba(255,255,255,0.1)', borderColor:'rgba(255,255,255,0.2)'} : {}}>
                        <DuoIcon 
                          name={isLifetime ? 'Crown' : (isFeatured ? 'Zap' : (p.name === 'trial' ? 'Star' : 'Shield'))} 
                          size={isLifetime ? 32 : 24} 
                          color={isLifetime ? "#FDE68A" : "var(--accent)"} 
                        />
                      </div>
                      <div className="lp-plan-details">
                        <h3 className="lp-plan-title">{isLifetime ? 'Akses Selamanya' : p.display_name}</h3>
                        <p className="lp-plan-desc">{p.description}</p>
                        
                        {isLifetime && (
                          <div style={{marginTop: '20px'}}>
                            <div style={{display:'flex', alignItems:'center', justifyContent: 'flex-start', gap:'8px', marginBottom:'16px'}}>
                              <DuoIcon name="Award" size={20} color="#FDE68A" />
                              <span style={{color:'#FDE68A', fontWeight:800, fontSize:'14px'}}>FULL ACCESS UNLOCKED</span>
                            </div>
                            <div className="lp-sc-progress-wrap is-lifetime" style={{ margin: '0 0 12px 0', background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(253, 230, 138, 0.2)' }}>
                                <div className="lp-sc-progress-bar is-lifetime" style={{ width: `${scarcityProgressPercent}%`, background: 'linear-gradient(90deg, #FDE68A, #D97706)' }}></div>
                            </div>
                            <div style={{fontSize:'12px', color:'#FDE68A', fontWeight:700, marginTop:'8px', textAlign:'left'}}>Sisa {scarcity.remaining_slots} dari {scarcity.total_slots} slot</div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="lp-plan-meta">
                      <div className="lp-plan-price">
                        {p.price === 0 ? 'Gratis' : (
                          <>
                            <span className="lp-currency">Rp</span>
                            {p.price.toLocaleString()}
                          </>
                        )}
                        {p.price > 0 && !isLifetime && <span>/bln</span>}
                        {isLifetime && <span>/sekali bayar</span>}
                      </div>

                      <Link href="/register" className={`lp-plan-cta ${isFeatured || isLifetime ? 'solid' : 'outline'}`}>
                        {isLifetime ? 'Amankan Akses Selamanya' : 'Mulai Sekarang'}
                      </Link>
                    </div>

                    {!isLifetime && <div className="lp-card-divider"></div>}
                    {!isLifetime && (
                      <div style={{width:'100%'}}>
                        <ul className="lp-blist truncated">
                          {(p.enrichedItems || []).map((feat: any) => (
                            <li key={feat.key} className={feat.included ? '' : 'is-missing'}>
                              <DuoIcon 
                                name={feat.included ? "Check" : "X"} 
                                size={16} 
                                color={feat.included ? "var(--green)" : "var(--text-muted)"} 
                              /> 
                              <span>{feat.label} {feat.value && `: ${feat.value}`}</span>
                            </li>
                          ))}
                        </ul>
                        {(p.enrichedItems || []).length > 6 && (
                          <button className="lp-see-more-btn">Lihat Semua Fitur</button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            };

            return (
              <>
                <div className="lp-pricing reveal">
                  {plans.filter((p: any) => p.name !== 'enterprise').map((p: any) => renderPlanCard(p))}
                </div>
                <div className="lp-scroll-hint">
                  <div className="lp-scroll-dot-pill" />
                  <span className="lp-scroll-text">Geser Paket</span>
                </div>

                <div className="reveal" style={{width:'100%', maxWidth:'1200px', margin:'40px auto 0'}}>
                  {plans.filter((p: any) => p.name === 'enterprise').map((p: any) => renderPlanCard(p))}
                </div>
              </>
            );
          })()}
        </div>
      </section>

      <section className="lp-section lp-bg-dark">
        <div className="lp-inner reveal">
          <div className="lp-label">Contoh Testimoni (ilustrasi)</div>
          <h2 className="lp-title">Mereka sudah jualan<br/><em>lebih mudah</em></h2>
          <div className="lp-testi">
            {[
              {i:'S',q:'"Sebelumnya saya pakai 3 aplikasi berbeda untuk kasir, stok, dan toko online. Sekarang cukup satu. Pesanan tidak pernah terlewat lagi."',n:'Siti Rahma',b:'Toko Bunga Contoh | Florist'},
              {i:'B',q:'"Setup-nya gampang banget, setengah jam sudah bisa langsung transaksi. Print struk thermal yang paling saya suka."',n:'Budi Santoso',b:'Kedai Kopi Contoh | F&B'},
              {i:'R',q:'"Toko online-nya langsung jadi, tidak perlu coding sama sekali. Pelanggan bisa order sendiri, saya tinggal konfirmasi."',n:'Rina Wulandari',b:'Butik Contoh | Fashion'},
            ].map(t=>(
              <div key={t.n} className="lp-tcard">
                <div className="lp-tstars">Rating: 5/5</div>
                <p className="lp-tquote">{t.q}</p>
                <div className="lp-tauthor">
                  <div className="lp-tavatar">
                    {t.i}
                  </div>
                  <div><div className="lp-tname">{t.n}</div><div className="lp-tbiz">{t.b}</div></div>
                </div>
              </div>
            ))}
          </div>
          <div className="lp-scroll-hint">
            <div className="lp-scroll-dot-pill" />
            <span className="lp-scroll-text">Geser Seller</span>
          </div>
        </div>
      </section>

      <section className="lp-section" id="faq">
        <div className="lp-inner reveal">
          <div className="lp-label">FAQ</div>
          <h2 className="lp-title">Pertanyaan yang<br/><em>sering ditanyakan</em></h2>
          <div className="lp-faq-list">
            {[
              {q:'Saya orangnya gaptek (gagap teknologi), apa benar-benar bisa pakai Maret?',a:'Pasti bisa! Maret didesain semudah main WhatsApp. Tidak ada menu ribet. Cukup klik foto produk, masukkan jumlah, selesai! Laporan jualan langsung jadi otomatis tanpa perlu hitung manual lagi.'},
              {q:'Kalau HP saya rusak atau hilang, apakah semua data jualan saya bakal ikut hilang?',a:'Tidak perlu khawatir! Data tokomu aman di "awan" (cloud). Kamu tinggal ambil HP lain, login, dan semua data produk, stok, sampai laporan jualan sudah ada di situ lagi. 100% aman!'},
              {q:'Katanya Gratis Selamanya, apa nanti tiba-tiba bakal disuruh bayar mahal?',a:'Paket Gratis kami tetap gratis selamanya untuk bisnis kecil. Jika tokomu makin laris dan butuh fitur lebih canggih, baru kamu bisa pilih paket berbayar. Adil, transparan, dan tanpa paksaan.'},
              {q:'Apa Maret bakal ambil potongan duit dari setiap barang yang saya jual?',a:'Sama sekali tidak! 100% keuntungan jualan adalah milikmu. Maret tidak mengambil komisi sepeserpun dari transaksi kasirmu. Kami alat bantu bisnismu, bukan penarik upeti.'},
              {q:'Kalau internet di toko lagi lemot atau mati, kasir masih bisa jalan?',a:'Bisa! Maret tetap bisa catat transaksi meski internet lagi mogok. Begitu ada sinyal lagi, data akan otomatis tersimpan. Jualan tidak boleh berhenti cuma gara-gara sinyal!'},
              {q:'Uang hasil jualan dari QRIS dan Online kapan masuk ke rekening saya?',a:'Prosesnya sangat cepat dan transparan. Semua uang yang masuk bisa kamu tarik langsung ke rekening bank pribadimu kapan saja. Kamu punya kendali penuh atas uang tokomu sendiri.'},
              {q:'Saya butuh printer khusus gak buat cetak struk pembeli?',a:'Tidak perlu printer mahal. Maret cocok dengan hampir semua printer struk (thermal) di pasaran. Bahkan, kamu bisa kirim struk via WhatsApp saja biar lebih hemat kertas dan ramah lingkungan.'},
              {q:'Apa staff atau kasir saya bisa hapus transaksi diam-diam?',a:'Tidak bisa sembarangan. Kamu sebagai owner punya kendali penuh. Staff hanya bisa akses apa yang kamu izinkan. Semua riwayat transaksi tercatat rapi, jadi risiko kecurangan bisa ditekan habis.'},
              {q:'Gimana kalau saya punya lebih dari satu cabang toko?',a:'Maret sangat mendukung cabang banyak! Kamu bisa pantau semua stok dan omzet tiap cabang cuma dari satu HP. Gak perlu keliling toko tiap hari, semua laporan terkumpul jadi satu.'},
              {q:'Berarti harus input ribuan barang satu-satu ya? Ribet dong?',a:'Gak perlu repot! Kamu bisa langsung upload ribuan data barang sekaligus lewat Excel. Tinggal upload, dan tokomu langsung siap jualan dalam hitungan detik. Cepat dan anti-ribet!'},
              {q:'Berapa lama waktu yang dibutuhkan sampai saya bisa mulai jualan?',a:'Kurang dari 5 menit! Daftar, masukkan nama toko, upload foto produk, dan kamu sudah bisa terima pembeli pertama. Kami buat semuanya instan karena waktu kamu sangat berharga.'},
              {q:'Kalau saya bingung cara pakainya, ada orang yang bisa ditanya?',a:'Tentu! Tim bantuan kami manusia asli (bukan robot) siap sedia di WhatsApp untuk membantu jika ada kendala. Kami temani sampai kamu mahir dan lancar jualan!'},
            ].map(f=>(
              <div key={f.q} className="lp-faq-item">
                <div className="lp-faq-q">{f.q}</div>
                <div className="lp-faq-a">{f.a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-cta-final reveal">
        <h2 className="lp-title">Siap jualan lebih mudah?</h2>
        <p className="lp-sub">Jangan sampai ketinggalan Batch #1 Early Access. Ambil slot Anda sekarang sebelum kuota penuh.</p>
        <Link href="/register" className="lp-btn-hero">Daftar Gratis Sekarang <DuoIcon name="ArrowRight" size={18} color="#fff" /></Link>
        <p className="lp-cta-note">Atau hubungi kami via <a href="https://wa.me/6289628147748?text=Halo+admin,+saya+ingin+tanya+seputar+Maret+POS" target="_blank" rel="noopener noreferrer">WhatsApp</a> untuk demo</p>
      </section>

      <Footer />

      <div id="lp-overlay" className="lp-mobile-overlay"></div>
      <div id="lp-mobile-menu" className="lp-mobile-menu">
        <div className="lp-mobile-menu-header">
          <div className="lp-logo"><img src="/logo_maret.svg" alt="Maret" style={{height: 28}} /></div>
          <button id="lp-close-btn" className="lp-mobile-close" style={{background:'none', border:'none', cursor:'pointer'}}><DuoIcon name="X" size={24} color="var(--brown)" /></button>
        </div>
        <div className="lp-mobile-menu-body">
          <a href="#fitur" className="lp-mobile-link"><i><DuoIcon name="Zap" size={18} /></i> Fitur</a>
          <a href="#harga" className="lp-mobile-link"><i><DuoIcon name="CreditCard" size={18} /></i> Harga</a>
          <a href="#cara-kerja" className="lp-mobile-link"><i><DuoIcon name="Layout" size={18} /></i> Cara Kerja</a>
          <a href="#faq" className="lp-mobile-link"><i><DuoIcon name="MessageCircle" size={18} /></i> FAQ</a>
          <a href="https://wa.me/6289628147748?text=Halo+admin,+saya+ingin+tanya+seputar+Maret+POS" target="_blank" className="lp-mobile-link" style={{marginBottom:'12px'}}><i><DuoIcon name="MessageCircle" size={18} /></i> Hubungi WhatsApp</a>
          
          <div style={{padding:'20px 16px', display:'flex', flexDirection:'column', gap:'12px', borderTop:'2px solid var(--cream-border)', marginTop:'20px'}}>
            {!isLoggedIn ? (
              <>
                <a href="/login" className="lp-btn-ghost" style={{justifyContent:'center', width:'100%', border: '1.5px solid var(--brown)', borderRadius: '12px', padding:'14px', color: 'var(--brown)', fontSize:'15px', fontWeight:'700', textDecoration:'none', textAlign:'center'}}>Masuk ke Akun</a>
                <a href="/register" className="lp-btn-nav" style={{justifyContent:'center', width:'100%', padding:'14px', background:'var(--brown)', color:'#fff', borderRadius:'12px', fontSize:'15px', fontWeight:'700', textDecoration:'none', textAlign:'center', boxShadow:'0 4px 12px rgba(0,0,0,0.1)'}}>Daftar Gratis Sekarang</a>
              </>
            ) : (
              <a href={isAdmin ? "/admin" : "/dashboard"} className="lp-btn-nav" style={{justifyContent:'center', width:'100%', padding:'14px', background:'var(--brown)', color:'#fff', borderRadius:'12px', fontSize:'15px', fontWeight:'700', textDecoration:'none', textAlign:'center'}}>Buka Dashboard</a>
            )}
          </div>
        </div>
      </div>

      <a href="https://wa.me/6289628147748?text=Halo+admin,+saya+ingin+tanya+seputar+Maret+POS" target="_blank" rel="noopener noreferrer" className="lp-floating-wa" aria-label="Tanya via WhatsApp">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.996 2C6.471 2 2 6.471 2 12.002c0 2.196.721 4.237 1.93 5.864l-1.343 4.103 4.286-1.127a9.945 9.945 0 005.123 1.411H12A10.007 10.007 0 0022 12.002C22 6.471 17.525 2 11.996 2zm0 18.397a8.211 8.211 0 01-4.256-1.19l-.304-.182-3.16.83.844-3.08-.198-.316A8.188 8.188 0 013.738 12c0-4.551 3.702-8.254 8.258-8.254 4.555 0 8.261 3.703 8.261 8.254 0 4.555-3.706 8.258-8.261 8.258h-.002zm4.536-6.183c-.249-.124-1.469-.725-1.696-.808-.228-.083-.393-.124-.559.124-.166.249-.641.808-.786.973-.145.166-.29.187-.539.062a6.762 6.762 0 01-1.992-1.229c-.615-.623-1.026-1.392-1.144-1.641-.118-.249-.012-.383.111-.508.113-.114.249-.29.373-.435.124-.145.165-.249.249-.415.083-.166.041-.311-.021-.435-.062-.124-.559-1.348-.766-1.846-.201-.486-.406-.419-.559-.427-.145-.008-.31-.008-.476-.008-.166 0-.435.062-.662.311-.228.249-.87 8.5-.87 2.074 0 1.224.89 2.408 1.015 2.573.124.166 1.761 2.686 4.269 3.766 2.508 1.081 2.508.721 2.964.68.456-.041 1.469-.601 1.676-1.183.207-.581.207-1.08.145-1.183-.062-.104-.228-.166-.476-.29l-.001-.001z"/>
        </svg>
      </a>

      <script dangerouslySetInnerHTML={{ __html: `
        // Scroll Reveal
        const observerOptions = { threshold: 0.1 };
        const observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('active');
            }
          });
        }, observerOptions);

        document.querySelectorAll('.reveal').forEach((el) => {
          observer.observe(el);
        });

        // Tab Segmentasi
        const tabs = document.querySelectorAll('.lp-seg-tab');
        const contents = document.querySelectorAll('.lp-seg-content');

        tabs.forEach(tab => {
          tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            const target = document.querySelector('.lp-seg-content[data-seg="' + tab.dataset.seg + '"]');
            if(target) target.classList.add('active');
          });
        });

        // FAQ Accordion
        const faqItems = document.querySelectorAll('.lp-faq-item');
        faqItems.forEach(item => {
          const question = item.querySelector('.lp-faq-q');
          question.addEventListener('click', () => {
            const isOpen = item.classList.contains('open');
            faqItems.forEach(f => f.classList.remove('open'));
            if (!isOpen) item.classList.add('open');
          });
        });

        // Mobile Menu Toggle logic
        const menuBtn = document.getElementById('lp-menu-btn');
        const closeBtn = document.getElementById('lp-close-btn');
        const overlay = document.getElementById('lp-overlay');
        const mobileMenu = document.getElementById('lp-mobile-menu');
        const drawerLinks = document.querySelectorAll('.lp-mobile-link');

        function toggleMenu() {
          mobileMenu.classList.toggle('open');
          overlay.classList.toggle('active');
          document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
        }

        if(menuBtn) menuBtn.addEventListener('click', toggleMenu);
        if(closeBtn) closeBtn.addEventListener('click', toggleMenu);

        document.querySelectorAll('.lp-see-more-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const list = btn.previousElementSibling;
            const isTruncated = list.classList.toggle('truncated');
            btn.textContent = isTruncated ? 'Lihat Semua Fitur' : 'Sembunyikan';
          });
        });
        if(overlay) overlay.addEventListener('click', toggleMenu);
        drawerLinks.forEach(link => link.addEventListener('click', toggleMenu));

        // Scroll Effect Nav
        const nav = document.getElementById('lp-nav');
        window.addEventListener('scroll', () => {
          if(window.scrollY > 40) nav.classList.add('scrolled');
          else nav.classList.remove('scrolled');
        });
      `}} />

      {scarcity.show_banner && (
        <Link href="/register" className="lp-banner">
          {formattedBannerText.includes('.') ? (
            <>
              <span>{formattedBannerText.split('.')[0]}.</span>
              <span style={{opacity: 0.9, fontSize: '11px', fontWeight: 600}}>{formattedBannerText.split('.')[1]}</span>
            </>
          ) : (
            <span>{formattedBannerText}</span>
          )}
        </Link>
      )}
    </div>
  )
}
