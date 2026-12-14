import React from 'react'
import LegalLayout from '@/components/ui/LegalLayout'

export default function PrivacyPage() {
  return (
    <LegalLayout title="Kebijakan Privasi" updated="13 April 2026">
      <p>
        Selamat datang di Maret. Privasi Anda adalah prioritas utama kami. Kebijakan Privasi ini menjelaskan bagaimana 
        kami mengumpulkan, menggunakan, dan melindungi informasi Anda saat menggunakan platform kami.
      </p>

      <h2>1. Informasi yang Kami Kumpulkan</h2>
      <p>
        Kami mengumpulkan informasi yang Anda berikan langsung kepada kami saat mendaftar, seperti nama, alamat email, 
        nomor telepon, nama toko, dan data transaksi bisnis Anda. Data ini diperlukan untuk menyediakan layanan kasir 
        dan manajemen toko yang efektif.
      </p>

      <h2>2. Penggunaan Data</h2>
      <p>
        Data Anda digunakan semata-mata untuk keperluan operasional platform Maret, termasuk:
      </p>
      <ul>
        <li>Menyediakan layanan kasir digital dan toko online.</li>
        <li>Mengelola inventaris dan pesanan pelanggan Anda.</li>
        <li>Memberikan dukungan teknis dan layanan pelanggan.</li>
        <li>Mengirimkan notifikasi penting terkait akun atau pembaruan fitur.</li>
      </ul>

      <h2>3. Keamanan Data</h2>
      <p>
        Kami menerapkan standar keamanan industri untuk melindungi data Anda dari akses yang tidak sah. Semua data 
        transaksi dienkripsi dan disimpan dengan aman. Kami tidak akan pernah menjual atau membagikan data pribadi 
        Anda kepada pihak ketiga untuk tujuan pemasaran tanpa izin eksplisit dari Anda.
      </p>

      <h2>4. Hak Anda</h2>
      <p>
        Anda memiliki hak untuk mengakses, mengoreksi, atau menghapus data pribadi Anda kapan saja melalui dashboard 
        akun Anda. Jika Anda memilih untuk menghapus akun, kami akan menghapus data Anda secara permanen sesuai dengan 
        ketentuan hukum yang berlaku.
      </p>

      <h2>5. Hubungi Kami</h2>
      <p>
        Jika Anda memiliki pertanyaan mendalam mengenai kebijakan privasi kami, jangan ragu untuk menghubungi tim kami di 
        <a href="mailto:dev@dpopstudio.co" style={{color: 'var(--lp-accent)', textDecoration: 'none', fontWeight: 600}}> dev@dpopstudio.co </a>.
      </p>
    </LegalLayout>
  )
}
