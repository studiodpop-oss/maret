'use client';

import React, { useState } from 'react';
import { motion, PanInfo } from 'framer-motion';
import DuoIcon from '@/components/ui/DuoIcon';

const cards = [
  { title: 'Smart POS Kasir', desc: 'Transaksi cepat dengan interface intuitif. Support custom receipt logo & split payment.', icon: 'Layout', color: ['#FDF7D3', '#E8D588'] },
  { title: 'Toko Online', desc: 'Buka toko online mandiri dalam 1 klik. Terintegrasi payment gateway QRIS & cek ongkir otomatis.', icon: 'Globe', color: ['#D4EDEC', '#8DB5B2'] },
  { title: 'Stok Otomatis', desc: 'Update stok real-time saat jualan. Dilengkapi low stock alerts & tracking multi-satuan.', icon: 'Package', color: ['#EBE1F8', '#A396B8'] },
  { title: 'WhatsApp System', desc: 'Kirim struk digital dan update pesanan ke pelanggan via WhatsApp secara otomatis.', icon: 'Zap', color: ['#E2F2E4', '#9ABF9E'] },
  { title: 'Multi Cabang', desc: 'Buka cabang baru tanpa ribet. Pantau semua toko dari satu pusat dengan hak akses per staff.', icon: 'Target', color: ['#FFE8D6', '#D4A373'] },
  { title: 'Loyalty Member', desc: 'Kumpulkan data pelanggan & buat program poin berbasis CRM untuk tingkatkan pembelian berulang.', icon: 'Users', color: ['#FDE2E4', '#CD9A9F'] }
];

export default function ArcCarousel() {
  const [activeIndex, setActiveIndex] = useState(2); // Middle item default

  const handleDragEnd = (e: any, info: PanInfo) => {
    // Threshold for snapping
    if (info.offset.x < -40) {
      // Dragged left -> show next card on the right
      setActiveIndex((prev) => Math.min(prev + 1, cards.length - 1));
    } else if (info.offset.x > 40) {
      // Dragged right -> show prev card on the left
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    }
  };

  const getCardProps = (offset: number) => {
    if (offset === 0) {
      // CENTER CARD
      return { scale: 1, opacity: 1, rotate: 0, y: 0, x: 0, zIndex: 10, filter: "blur(0px)" };
    } else if (offset === 1) {
      // NEAR RIGHT
      return { scale: 0.85, opacity: 0.75, rotate: 15, y: 40, x: 220, zIndex: 5, filter: "blur(1px)" };
    } else if (offset === -1) {
      // NEAR LEFT
      return { scale: 0.85, opacity: 0.75, rotate: -15, y: 40, x: -220, zIndex: 5, filter: "blur(1px)" };
    } else if (offset >= 2) {
      // FAR RIGHT
      const extra = offset - 2;
      return { scale: 0.65, opacity: 0.4 - (extra * 0.1), rotate: 25, y: 80, x: 340 + (extra * 20), zIndex: 1, filter: "blur(2px)" };
    } else { 
      // FAR LEFT
      const extra = Math.abs(offset) - 2;
      return { scale: 0.65, opacity: 0.4 - (extra * 0.1), rotate: -25, y: 80, x: -340 - (extra * 20), zIndex: 1, filter: "blur(2px)" };
    }
  };

  return (
    <div className="lp-arc-wrapper" style={{ touchAction: 'pan-y' }}>
      <div className="lp-arc-track">
        {cards.map((c, index) => {
          const offset = index - activeIndex;
          const props = getCardProps(offset);
          
          return (
            <motion.div
              key={index}
              className="lp-arc-card"
              onClick={() => setActiveIndex(index)}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.1}
              onDragEnd={handleDragEnd}
              initial={false}
              animate={{
                scale: props.scale,
                opacity: props.opacity,
                rotate: props.rotate,
                y: props.y,
                x: props.x,
                zIndex: props.zIndex,
                filter: props.filter
              }}
              whileHover={{
                scale: offset === 0 ? 1.02 : props.scale + 0.02
              }}
              transition={{ type: "spring", stiffness: 200, damping: 25 }}
              style={{
                background: `linear-gradient(135deg, ${c.color[0]}, ${c.color[1]})`,
              }}
            >
              <div className="lp-arc-icon"><DuoIcon name={c.icon as any} size={28} /></div>
              <h3 className="lp-arc-title">{c.title}</h3>
              <p className="lp-arc-desc">{c.desc}</p>
            </motion.div>
          );
        })}
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .lp-arc-wrapper { 
          position: relative; 
          width: 100%; 
          height: 550px; 
          display: flex; 
          justify-content: center; 
          margin-top: 40px; 
        }
        .lp-arc-track { 
          position: relative; 
          width: 100%; 
          max-width: 1000px;
          height: 100%;
          display: flex;
          justify-content: center;
        }
        .lp-arc-card { 
          position: absolute; 
          top: 40px;
          left: 50%;
          margin-left: -130px;
          width: 260px; 
          height: 380px; 
          border-radius: 20px; 
          padding: 40px 24px; 
          display: flex; 
          flex-direction: column; 
          align-items: center; 
          text-align: center; 
          box-shadow: 0 20px 40px rgba(0,0,0,0.08); 
          border: 1px solid rgba(255,255,255,0.4); 
          user-select: none;
          cursor: pointer;
        }
        .lp-arc-card:active {
          cursor: grabbing;
        }
        .lp-arc-icon { margin-bottom: 24px; color: var(--brown); width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.4); border-radius: 50%; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .lp-arc-title { font-size: 22px; font-weight: 800; color: var(--brown); margin-bottom: 16px; line-height: 1.2; }
        .lp-arc-desc { font-size: 14px; color: var(--brown); font-weight: 600; line-height: 1.6; margin-bottom: auto; opacity: 0.85; pointer-events: none; }
        
        @media(max-width: 768px) {
          .lp-arc-wrapper { 
            height: 480px; 
          }
          .lp-arc-card { width: 230px; height: 350px; padding: 32px 20px; left: 50%; margin-left: -115px; }
          .lp-arc-title { font-size: 18px; }
          .lp-arc-desc { font-size: 13px; }
        }
      `}} />
    </div>
  );
}
