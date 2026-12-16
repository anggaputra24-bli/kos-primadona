# Pekerjaan tertunda

## Sebelum website dipasang di internet (wajib)
- [x] Pakai **HTTPS** — otomatis di Vercel (lihat bagian "Online di Vercel" di README).
- [x] Jalankan hasil `npm run build` + backend, bukan server pengembangan — Vercel memakai build otomatis.
- [x] `trust proxy` aktif di Vercel (`process.env.VERCEL`) agar pembatas percobaan login membaca IP pengunjung.
- [x] **CSP** dan header keamanan lain di `vercel.json` (diuji: tidak ada pelanggaran di halaman publik & admin).
- [x] **CORS** dimatikan: website & API satu alamat, jadi website lain tidak bisa memanggil API.
- [ ] Buat `JWT_SECRET` dan `ADMIN_ACCESS_CODE` baru khusus server produksi.
- [ ] Cadangan rutin: jalankan `npm run data:ekspor` berkala (mengunduh data & foto online ke laptop).

## Keamanan & kerapian
- [x] Tulisan "Demo: admin / admin123" dihapus dari halaman login (README tetap menjelaskan akun bawaan untuk instalasi baru).
- [x] Validasi isian lokasi (`POST/PUT /api/lokasi`): kolom dikenal saja, wajib diisi, nomor WhatsApp & link peta dicek.
- [ ] `npm audit`: sisa celah ada di dependensi `exceljs` & `@vercel/blob` (keduanya sudah versi terbaru) — perbarui saat versi baru keluar.
  `zod` dinaikkan lewat `overrides` di package.json; celah kritis `cross-spawn` sudah diperbaiki.

## Konten
- [ ] Ganti foto hero Unsplash dengan **foto asli kos** (simpan di server sendiri agar intro portal cepat tampil).
- [ ] Ganti foto contoh kamar dengan foto asli lewat dashboard admin.
- [ ] Ganti nomor WhatsApp, alamat, dan peta contoh dengan data asli.
