# SIPARK USU (Sistem Informasi Parkir Universitas Sumatera Utara)

Prototipe web akademik sistem informasi parkir terpadu kampus Universitas Sumatera Utara berbasis **React JS + Vite + Tailwind CSS + Firebase**.

Sistem ini dirancang untuk menyelesaikan permasalahan parkir kampus seperti:
1. Ketidaktahuan ketersediaan slot parkir sebelum pengendara tiba di lokasi.
2. Penumpukan kendaraan pada area tertentu saat jam sibuk dan acara besar kampus (wisuda, seminar, expo).
3. Sulitnya pelaporan parkir liar atau kendaraan yang menghalangi jalur darurat.
4. Ketiadaan data historis okupansi untuk perencanaan rekayasa lalu lintas dan evaluasi kebijakan kampus.

---

## 🌟 Fitur Utama

- **Dual-Data Mode (Mode Ganda):**
  - **Mode Demonstrasi (Bawaan):** Berjalan langsung di peramban tanpa konfigurasi Firebase. Menggunakan LocalStorage yang telah di-seed dengan 24 titik lokasi parkir resmi USU, 8 laporan pengaduan, 8 kegiatan kampus, artikel edukasi, gerbang, dan gedung.
  - **Mode Firebase:** Aktif otomatis saat file `.env` diisi dengan kredensial Firebase Authentication, Firestore, dan Cloud Storage. Tersedia tombol *One-Click Seed* di menu Pengaturan Admin untuk memindahkan data demonstrasi ke Firestore secara instan.
- **Desain & Tipografi Autentik USU:**
  - Mengikuti panduan design system (`UI/ui3/sipark_usu_design_system.md`).
  - Palet warna: Forest Green (`#13412E`), Gold Accent (`#E5B342`), Soft Surface (`#F4F7F5`), High Contrast Text.
  - Font: Playfair Display (Headline), Poppins (Body/UI), Source Code Pro (Nomor Tiket & Koordinat).
  - Ikon: Google Material Symbols Outlined.
- **Transparansi Tanpa Real-Time Palsu:**
  - Setiap kartu kapasitas menampilkan timestamp pembaruan terakhir dan label sumber data (*manual petugas* / *simulasi*).
  - Indikator peringatan otomatis jika data belum diperbarui lebih dari 6 jam (*stale*).
- **Peta Interaktif Kampus (Leaflet + OpenStreetMap):**
  - Marker lokasi parkir dengan pewarnaan status okupansi (Tersedia / Padat / Penuh / Tutup).
  - Layer gerbang masuk, gedung fakultas, fasilitas umum, dan radius parkir sementara.
- **Simulator Parkir Acara Kampus:**
  - Prediksi kebutuhan parkir wisuda / seminar berdasarkan perkiraan jumlah motor dan mobil.
  - Analisis neraca surplus/defisit slot dan rekomendasi penambahan area sementara.
- **Sistem Pelaporan Kendala Parkir Terpadu:**
  - Pelapor mendapatkan nomor tiket unik (`SPK-YYYY-XXXX`).
  - Alur status lengkap: *Menunggu Verifikasi* → *Terverifikasi* → *Ditugaskan* → *Dalam Penanganan* → *Selesai* / *Ditolak*.
  - Notifikasi in-app kepada pelapor setiap kali status berubah.
  - Penolakan wajib menyertakan alasan. Privasi pelapor terlindungi pada halaman publik.
- **Audit Jejak Aktivitas (Activity Log):**
  - Mencatat setiap perubahan kapasitas, delegasi tugas, dan perubahan status oleh admin & petugas.

---

## 👤 Akun Demonstrasi

Aplikasi siap diuji langsung dengan akun berikut (Password sama untuk semua akun: `admin123` / `petugas123` / `pengguna123`):

| Peran (Role) | Email | Password | Hak Akses Utama |
|---|---|---|---|
| **Administrator** | `admin@sipark.usu.ac.id` | `admin123` | Dashboard eksekutif, CRUD parkir, peta, gedung, gerbang, kegiatan, simulator, delegasi laporan, analitik, pengaturan |
| **Petugas Parkir** | `petugas@sipark.usu.ac.id` | `petugas123` | Dashboard petugas, update kapasitas manual lokasi binaan, daftar tugas, update hasil penanganan & foto bukti, riwayat |
| **Pengguna / Sivitas** | `pengguna@sipark.usu.ac.id` | `pengguna123` | Dashboard pengguna, buat laporan pengaduan + foto bukti, lacak status tiket laporan, notifikasi, profil |

---

## 🧭 Struktur Halaman & Rute (PRD Sesuai §6)

### 1. Halaman Publik
- `/` — Beranda utama publik, ringkasan okupansi, quick search lokasi, agenda kegiatan, pengumuman.
- `/parking` — Pencarian & filter lokasi parkir (jenis kendaraan, status, area).
- `/parking/:id` — Detail lokasi parkir, okupansi bar, jam buka, fasilitas, peta mini, riwayat pembaruan kapasitas.
- `/map` — Peta kampus interaktif layar penuh dengan filter layer (parkir, gerbang, gedung, fasilitas).
- `/events` — Daftar agenda kegiatan kampus & perkiraan dampak parkir.
- `/events/:id` — Detail kegiatan, venue, estimasi kendaraan, rekomendasi kantong parkir.
- `/education` — Pusat edukasi, tips parkir, dan tata tertib kampus.
- `/education/:slug` — Artikel panduan & keselamatan berkendara.
- `/report` — Pusat pelaporan publik & pelacakan status tiket pengaduan tanpa login.
- `/announcements/:id` — Detail siaran pengumuman rekayasa lalu lintas / operasional.

### 2. Autentikasi
- `/login` — Masuk akun (Pengguna / Petugas / Admin). Tersedia tombol isi otomatis akun demo.
- `/register` — Pendaftaran akun sivitas baru (NIM/NIP, email, no HP).
- `/forgot-password` — Permintaan reset password.
- `/reset-password` — Form ubah password baru.

### 3. Dashboard Pengguna (`/dashboard`)
- `/dashboard` — Ringkasan laporan saya, notifikasi belum dibaca, agenda kampus, aksi cepat.
- `/dashboard/reports/create` — Formulir pengaduan kendala parkir (kategori, lokasi, foto bukti, waktu, persetujuan).
- `/dashboard/reports` — Riwayat laporan pengaduan pengguna dengan filter tanggal dan status.
- `/dashboard/reports/:id` — Detail laporan, foto bukti, timeline kronologi penanganan publik, alasan bila ditolak.
- `/dashboard/notifications` — Pusat notifikasi pengguna dengan filter tipe dan tombol tandai dibaca.
- `/dashboard/profile` — Kelola data akun, avatar profil, ubah password, dan logout.

### 4. Dashboard Petugas (`/officer`)
- `/officer/dashboard` — Ringkasan lokasi tugas, tugas aktif, peringatan data kedaluwarsa, pembaruan terakhir.
- `/officer/parking` — Daftar lokasi parkir yang diawasi oleh petugas bersangkutan.
- `/officer/parking/:id` — Detail lokasi binaan dan riwayat pembaruan lapangan.
- `/officer/parking/:id/update` — Form pembaruan kapasitas manual (jumlah terisi, kondisi, waktu, catatan).
- `/officer/tasks` — Daftar laporan pengaduan yang ditugaskan admin kepada petugas ini.
- `/officer/tasks/:id` — Detail tugas penanganan, lokasi kejadian, peta, instruksi admin.
- `/officer/tasks/:id/update` — Update penanganan tugas (mulai penanganan / selesai, upload foto hasil, catatan).
- `/officer/history` — Riwayat tugas yang telah selesai ditangani beserta durasi waktu penanganan.
- `/officer/profile` — Profil petugas, daftar pos lokasi penugasan, ubah password.

### 5. Dashboard Administrator (`/admin`)
- `/admin/dashboard` — KPI eksekutif, grafik tren laporan 7 hari, okupansi tertinggi, sebaran kategori, aktivitas petugas.
- `/admin/parking` — Manajemen seluruh titik lokasi parkir (tabel, search, filter, status, aksi CRUD).
- `/admin/parking/create` & `/admin/parking/:id/edit` — Form tambah/edit lokasi parkir dan koordinat peta.
- `/admin/map` — Editor peta visual (pindah marker lokasi, gerbang, gedung dengan klik peta).
- `/admin/facilities` — CRUD gedung fakultas, biro, dan fasilitas umum kampus.
- `/admin/gates` — CRUD gerbang masuk/keluar kampus dan tipe akses kendaraan.
- `/admin/events` — CRUD agenda kegiatan kampus & perkiraan kendaraan.
- `/admin/events/create` & `/admin/events/:id/edit` — Form tambah/edit kegiatan.
- `/admin/events/simulator` — Simulator neraca parkir acara kampus (kebutuhan vs kapasitas reguler + cadangan).
- `/admin/temporary-parking` — CRUD area kantong parkir sementara/insidental acara.
- `/admin/reports` — Manajemen seluruh pengaduan pengguna dengan filter prioritas & status.
- `/admin/reports/:id` — Penanganan pengaduan: verifikasi, delegasi tugas ke petugas, penolakan dengan alasan, catatan internal.
- `/admin/users` — Manajemen pengguna & pengaturan hak akses peran (User / Officer / Admin).
- `/admin/officers` — Manajemen petugas lapangan & penetapan lokasi pengawasan.
- `/admin/education` & `/admin/education/create` — Manajemen materi edukasi & tata tertib kampus.
- `/admin/announcements` & `/admin/announcements/create` — Siaran pengumuman operasional.
- `/admin/analytics` — Analitik tingkat lanjut: durasi penanganan, titik rawan, proyeksi beban acara, ekspor CSV.
- `/admin/activity-logs` — Audit log seluruh aktivitas aktor sistem.
- `/admin/settings` — Konfigurasi identitas aplikasi, ambang batas *stale data*, dan seed/reset database.

### 6. Halaman Sistem
- `/403` — Akses ditolak (*Forbidden*).
- `/404` — Halaman tidak ditemukan (*Not Found*).
- `/500` — Terjadi gangguan server (*Internal Server Error*).
- `/maintenance` — Mode pemeliharaan sistem.
- `/unauthorized` — Sesi memerlukan login (*Unauthorized*).

---

## 🛠️ Panduan Instalasi & Menjalankan

### Kebutuhan Sistem
- Node.js versi 18 atau 20 (Direkomendasikan Node.js 20 LTS).
- NPM atau PNPM.

### Langkah Menjalankan:
1. Masuk ke direktori aplikasi:
   ```bash
   cd sipark-usu
   ```
2. Instal dependensi:
   ```bash
   npm install
   ```
3. Jalankan server pengembang (Local Dev Server):
   ```bash
   npm run dev
   ```
4. Buka peramban di alamat: `http://localhost:5173`
   - *Aplikasi langsung dapat digunakan dengan data demonstrasi lengkap tanpa perlu membuat Firebase.*

---

## 🔌 Menghubungkan ke Firebase (Opsional)

Jika ingin beralih dari Mode Demo ke Firebase asli:

1. Buat proyek baru di [Firebase Console](https://console.firebase.google.com/).
2. Aktifkan layanan:
   - **Authentication** (Metode: *Email/Password*).
   - **Cloud Firestore** (Mulai dalam *production mode* atau *test mode*).
   - **Cloud Storage** (Untuk upload foto bukti dan banner).
3. Salin file `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
4. Buka `.env` dan isi dengan konfigurasi dari Firebase Console:
   ```env
   VITE_FIREBASE_API_KEY=AIzaSy...
   VITE_FIREBASE_AUTH_DOMAIN=sipark-usu.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=sipark-usu
   VITE_FIREBASE_STORAGE_BUCKET=sipark-usu.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
   VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef
   ```
5. Deploy aturan keamanan:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
6. Jalankan aplikasi, login sebagai Admin (`admin@sipark.usu.ac.id`), buka menu **Pengaturan**, lalu klik tombol **Jalankan Seed Firestore Sekarang**. Seluruh data 24 lokasi parkir, kegiatan, artikel, dan simulasi akan otomatis diunggah ke Firestore Anda!

---

## 📦 Build untuk Produksi

Untuk menghasilkan bundle produksi yang telah teroptimasi:

```bash
npm run build
```

Hasil build akan tersimpan di folder `dist/` dan siap di-deploy ke Firebase Hosting, Vercel, Netlify, atau web server kampus USU.

---

## 📄 Lisensi & Hak Cipta
Dibuat sebagai prototipe akademik Sistem Informasi Parkir Universitas Sumatera Utara (SIPARK USU). Seluruh data lokasi dan kegiatan adalah data simulasi untuk keperluan evaluasi prototipe.
