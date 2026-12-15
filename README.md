# SIMOBILE v2.0 - Aplikasi Kasir & Inventori Multi-Cabang Toko Makmur Jaya (UAS Ionic Angular PWA)

![Ionic Angular](https://img.shields.io/badge/Ionic-9.0-blue?logo=ionic)
![Angular](https://img.shields.io/badge/Angular-22.1-red?logo=angular)
![PWA](https://img.shields.io/badge/PWA-Offline--First-2e7d32)
![Status](https://img.shields.io/badge/Status-UAS%20Completed-brightgreen)

Aplikasi kasir berbasis Progressive Web App (**PWA**) **SIMOBILE** untuk operasional multi-cabang **"Toko Makmur Jaya"** milik Bu Marni. Proyek ini melanjutkan aplikasi UTS dengan mengintegrasikan **REST API Backend**, **Nested JSON**, **CRUD Produk ke Server**, **Local Storage Persistence**, **Capacitor Camera API**, **IndexedDB (Dexie.js) Offline Cache & Auto-Sync**, **PWA (Manifest, Service Worker, Splash Screen, Offline Fallback)**, serta **Peta Interaktif Cabang dengan Leaflet**.

- **Tautan Repository Git**: [https://github.com/AcediaArmagedon/SIMOBILE](https://github.com/AcediaArmagedon/SIMOBILE)
- **NRP**: `160422147`
- **Nama Kelompok**: `Kelompok Apriyanto`

---

## 1. Cara Instalasi & Menjalankan Aplikasi

### Prasyarat Sistem
- **Node.js**: `v20.x` / `v22.x` / `v24.x`
- **npm**: `v9.x` atau lebih baru

### Langkah Instalasi
1. **Clone Repository**:
   ```bash
   git clone https://github.com/AcediaArmagedon/SIMOBILE.git
   cd SIMOBILE
   ```
2. **Install Dependensi**:
   ```bash
   npm install --force
   ```

### Cara Menjalankan Aplikasi & Backend REST API
Proyek ini menyediakan **2 cara** untuk menjalankan aplikasi beserta backend REST API:

#### Cara A — Otomatis Sekaligus (Direkomendasikan)
Menjalankan **REST API Backend Server (`http://localhost:3000`)** dan **Ionic Angular Frontend (`http://localhost:4200`)** dalam satu perintah:
```bash
npm start
```

#### Cara B — Menjalankan Backend & Frontend Secara Terpisah
1. **Terminal 1 (Jalankan REST API Server di port 3000)**:
   ```bash
   npm run api
   # atau: node backend/server.js
   ```
2. **Terminal 2 (Jalankan Ionic Angular di port 4200)**:
   ```bash
   npm run web
   ```
3. Buka browser dan akses: **`http://localhost:4200`**

---

## 2. Konfigurasi Backend / REST API & Kredensial

### A. Node.js REST API Server (`backend/server.js` & `backend/db.json`)
- **Base URL**: `http://localhost:3000/api` (dikonfigurasi pada `src/app/services/produk.service.ts` properti `apiUrl`).
- **Penyimpanan Permanen**: Seluruh operasi tambah/edit/hapus produk, pengurangan stok, transaksi baru, dan upload foto kamera disimpan secara permanen ke file database JSON `backend/db.json` dan folder `backend/images/`.
- **Daftar Endpoint REST API**:
  | Method | Endpoint | Deskripsi |
  |---|---|---|
  | `GET` | `/api/produk` | Mengambil seluruh daftar produk dari database server |
  | `GET` | `/api/produk.php?id=:id` | Mengambil detail 1 produk berdasarkan ID |
  | `POST` | `/api/new_produk.php` | Menambah produk baru ke server (`x-www-form-urlencoded`) |
  | `POST` | `/api/update_produk.php` | Memperbarui data produk di server (`x-www-form-urlencoded`) |
  | `POST` | `/api/delete_produk.php` | Menghapus produk dari server (`x-www-form-urlencoded`) |
  | `POST` | `/api/upload_image.php` | Mengunggah foto kamera (`base64`) ke folder `backend/images/` |
  | `GET` | `/api/transaksi.php` | Mengambil daftar transaksi dengan struktur **Nested JSON** (`pelanggan`, `cabang`, dan array `items`) |
  | `POST` | `/api/new_transaksi.php` | Menyimpan transaksi baru & otomatis mengurangi stok produk di server |
  | `GET` | `/api/cabang` | Mengambil daftar lokasi cabang Toko Makmur Jaya beserta koordinat peta |

### B. Referensi Skrip PHP & MySQL (`backend/php/`)
Bagi pengujian menggunakan server Apache/MySQL (`ubaya.fun` / XAMPP), disediakan juga skrip PHP (`mysqli` dengan *Prepared Statement* & `bind_param`) di dalam folder `backend/php/`:
- **File SQL**: `backend/php/simobile.sql`
- **Kredensial Default MySQL**:
  - Host: `localhost`
  - Username: `hybrid_160422147`
  - Password: `ubaya`
  - Database: `hybrid_160422147`

---

## 3. Daftar Fitur yang Berhasil Diimplementasikan (UTS & UAS)

### Fitur UAS (Week 8 – Week 14)
1. **Integrasi Web Service (`HttpClient` & `Observable`)**:
   - Seluruh data katalog produk, riwayat transaksi, dan daftar cabang diambil dari REST API menggunakan Angular `HttpClient` (`GET` dan `POST` dengan `HttpHeaders` & `URLSearchParams`).
   - Dilengkapi **Loading Indicator (`<ion-spinner>`)** dan **Pesan Error/Offline** yang jelas di setiap halaman pemanggilan API.
2. **Penanganan Nested JSON dengan Model/Interface TypeScript**:
   - Endpoint `/api/transaksi.php` mengembalikan struktur JSON bersarang yang terdiri dari data transaksi induk, objek bersarang `pelanggan` (`nama`, `telepon`, `alamat`), objek bersarang `cabang` (`id`, `nama`, `alamat`), serta array bersarang `items` (`produkId`, `namaProduk`, `hargaBeli`, `hargaJual`, `jumlah`, `subtotal`).
   - Ditampilkan secara lengkap pada kartu Riwayat Transaksi dan Modal Struk Nota menggunakan interface `Transaksi`, `PelangganTransaksi`, `CabangTransaksi`, dan `TransaksiItem`.
3. **CRUD Produk Penuh via REST API**:
   - Tambah produk baru (`addProdukApi`), edit produk (`updateProdukApi`), dan hapus produk (`deleteProdukApi`) langsung tersimpan ke database server (`backend/db.json`).
4. **Local Storage Persistence**:
   - Menyimpan preferensi **Mode Gelap (`simobile_dark_mode`)**, **Cabang Kasir Aktif (`simobile_cabang_aktif`)**, serta **Isi Keranjang Belanja & Draft Pelanggan yang belum checkout (`simobile_cart_items`, `simobile_cart_pelanggan`, `simobile_cart_metode`)** menggunakan `localStorage.setItem` dan `localStorage.getItem` agar tidak hilang saat aplikasi ditutup.
5. **Camera Handling (`@capacitor/camera` & `@ionic/pwa-elements`)**:
   - Fitur pilihan sumber foto produk (`URL Gambar` atau `Kamera Perangkat`) menggunakan `ion-radio-group`.
   - Mengambil foto langsung dari kamera menggunakan `Camera.getPhoto({ quality: 50, resultType: CameraResultType.Base64, source: CameraSource.Camera })` dan mengunggahnya ke server (`upload_image.php`).
   - **Penanganan Izin Kamera Ditolak**: Menangkap penolakan izin kamera (`try/catch`) dan menampilkan pesan peringatan yang jelas tanpa merusak atau me-reset isian form.
6. **IndexedDB (Dexie.js) untuk Mode Offline & Auto-Sync**:
   - Menggunakan library **Dexie.js** (`SimobileDatabase` di `src/app/services/dexie.service.ts`) dengan tabel `produkStore`, `transaksiStore`, dan `pendingSyncStore`.
   - Saat internet atau server mati, aplikasi otomatis membaca cache produk dan transaksi terakhir dari **IndexedDB** sehingga kasir tetap bisa melihat katalog produk.
   - Setiap perubahan (tambah/edit/hapus produk atau checkout transaksi) saat offline disimpan di `pendingSyncStore` IndexedDB dan **otomatis disinkronkan ke server** (`window.addEventListener('online')`) begitu koneksi internet kembali menyala.
   - Tersedia juga tombol **"Simulasi Mode Offline"** di menu drawer samping & halaman Profil untuk memudahkan pengujian mode offline saat demo.
7. **Konversi ke Progressive Web App (PWA)**:
   - Dilengkapi `manifest.webmanifest` (di folder `src/` dan `public/`), `@angular/service-worker` (`ngsw-config.json`), serta set ikon aplikasi lengkap (`72x72` s/d `512x512`).
   - Dilengkapi **Splash Screen** saat aplikasi dibuka dan **Halaman Fallback Offline (`src/offline.html` & in-app Offline Fallback View)** saat perangkat dibuka tanpa koneksi internet.
8. **Peta Cabang Toko dengan Leaflet**:
   - Halaman **Peta Cabang (`/cabang`)** menggunakan library **Leaflet** dan Google Streets Tile Layer.
   - Menampilkan **3 lokasi cabang Toko Makmur Jaya** di Surabaya (Cabang Pusat Rungkut, Cabang 2 Gubeng, Cabang 3 Wonokromo).
   - Setiap marker cabang pada peta dapat diklik untuk menampilkan popup dan kartu informasi lengkap (**Nama Cabang**, **Alamat**, **Jam Operasional**, dan **Kontak**).

### Fitur UTS yang Tetap Terintegrasi
- Navigasi Bottom Tabs & Side Drawer Menu (`ion-tabs` + `ion-menu`).
- Dashboard Ringkasan Kasir (Total Produk, Transaksi, Omzet, Profit, Produk Terlaris, Peringatan Stok Menipis).
- Pencarian Produk Real-Time (`[(ngModel)]`) & Filter Kategori Chips.
- Detail Produk via Route Parameter (`/produk-detail/:id`) dengan kalkulasi margin keuntungan.
- Reactive Forms dengan validasi lengkap pada form tambah/edit produk.
- Custom Theme Toko Makmur Jaya (Hijau Emerald & Amber Gold), Dark Mode, serta animasi CSS & `ion-item-sliding`.
