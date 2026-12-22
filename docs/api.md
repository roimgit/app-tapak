# Kontrak REST API Tapak.

Backend API berjalan pada `http://localhost:5000` (secara lokal diakses oleh frontend melalui Vite Reverse Proxy di `/api`).  
Seluruh modul mendukung prefix terversi **`/api/v1/...`** sekaligus alias legacy **`/api/...`**.

---

## 1. Health Check

### `GET /health`
Memverifikasi status layanan Express dan koneksi PostgreSQL (`SELECT 1`).

**Respons `200 OK` (Terhubung)**:
```json
{
  "status": "healthy",
  "service": "tapak-backend-api",
  "timestamp": "2026-12-17T02:28:07.924Z",
  "database": "connected"
}
```
Jika database tidak dapat dijangkau, server mengembalikan HTTP `503 Service Unavailable` dengan `status: "degraded"` dan `database: "disconnected"`.

---

## 2. Modul Otentikasi (`/api/v1/auth` & `/api/auth`)

Sumber: [backend/src/modules/auth/auth.routes.ts](../backend/src/modules/auth/auth.routes.ts)

Sesi pengguna disimpan pada cookie **`tapak_session`** bertipe **`HttpOnly`** dan bertanda tangan **HMAC-SHA256** (`SameSite=Lax` di development, `SameSite=None; Secure` di production). Kata sandi pengguna di-hash menggunakan **`crypto.scryptSync`** dengan salt acak per pengguna.

| Method | Path | Deskripsi & Payload |
| :--- | :--- | :--- |
| `POST` | `/login` | Body `{ "email": string, "password": string }`. Akun `SUPER_ADMIN` wajib cocok dengan `ADMIN_EMAIL` & `ADMIN_PASSWORD` di `backend/.env` (tanpa fallback hardcoded). Pengguna reguler wajib sudah terdaftar dengan `password_hash` valid (tidak ada auto-register saat login). Mengatur cookie `tapak_session`. |
| `POST` | `/register` | Body `{ "email": string, "password": string (min 8 karakter), "name"?: string, "phone"?: string }`. Mendaftarkan pengguna baru dengan `scrypt` hash (`is_verified: false`) dan mengatur cookie `tapak_session`. |
| `GET` | `/me` | Memverifikasi cookie bertanda tangan `tapak_session` dan menyegarkan profil dari DB bila tersedia; mengembalikan `{ "authenticated": boolean, "user": object \| null }`. |
| `POST` | `/logout` | Menghapus cookie sesi `tapak_session` (beserta cookie legacy). |
| `GET` | `/google` | Menghasilkan token acak CSRF `state` pada cookie `tapak_oauth_state` (`HttpOnly`, TTL 10 menit), lalu redirect ke Google OAuth 2.0 (`openid email profile`). |
| `GET` | `/google/callback` (alias `/callback/google`) | Memverifikasi parameter `state` terhadap cookie `tapak_oauth_state` (constant-time), menukar `code` menjadi token, upsert profil ke tabel `users`, mengatur cookie `tapak_session`, dan redirect ke `${FRONTEND_APP_URL}/?auth=google_success`. |
| `GET` | `/kakao` | Memeriksa `KAKAO_CLIENT_ID` (bila belum dikonfigurasi redirect ke `/login?error=kakao_not_configured`), mengeluarkan cookie CSRF `tapak_oauth_state` (`HttpOnly`, TTL 10 menit), lalu redirect ke `https://kauth.kakao.com/oauth/authorize`. |
| `GET` | `/kakao/callback` (alias `/callback/kakao`) | Memverifikasi CSRF `state` (gagal -> `/login?error=invalid_state`), menukar `code` via `kauth.kakao.com/oauth/token`, mengambil profil `kapi.kakao.com/v2/user/me`, menautkan/membuat akun `User` berdasarkan `kakao_id` (fallback email deterministik `kakao_<id>@users.tapak.local` jika email Kakao tidak dibagikan), mengatur cookie `tapak_session`, dan redirect ke `${FRONTEND_APP_URL}/?auth=kakao_success`. |

---

## 3. Modul Listing Properti (`/api/v1/listings` & `/api/listings`)

Sumber: [backend/src/modules/listings/listings.routes.ts](../backend/src/modules/listings/listings.routes.ts)

### `GET /api/v1/listings`
Mengambil daftar ringkas `Listing` (payload kartu/pin peta tanpa `description`, `specs`, `amenities`, dan hanya 1 gambar thumbnail pertama untuk mencegah *over-fetching*) yang aktif (`is_available = true`, `approval_status = 'APPROVED'`), dibatasi maksimal **50 baris** (`LIMIT 50`).

**Query Parameters**:

| Parameter | Alias Didukung | Tipe | Keterangan |
| :--- | :--- | :--- | :--- |
| `q` | `query` | `string` | Pencarian teks pada `title`, `city`, `district`, atau `address` (case-insensitive). |
| `type` | `property_type` | `string` | Tipe properti (`Apartemen`, `Rumah`, `Kost`, `Vila`, `Ruko`, `Kantor`, `Gudang`, `Tanah`). |
| `city` | — | `string` | Filter nama kota (berlaku baik pada kueri reguler maupun cabang spasial `bounds`). |
| `tier` | `verification_tier` | `VerificationTier` | `NONE` \| `BRONZE` \| `SILVER` \| `GOLD`. |
| `transaction_type` | — | `TransactionType` | `DISEWAKAN` \| `DIJUAL`. |
| `bedrooms` | — | `number` | Jumlah kamar tidur minimal (divalidasi angka finit). |
| `min_price`, `max_price` | — | `number` | Rentang harga dalam Rupiah (mengembalikan `400` jika tidak valid/`NaN`). |
| `minLat`, `minLng`, `maxLat`, `maxLng` | — | `number` | Bounding box peta untuk kueri spasial PostGIS (`ST_MakeEnvelope` + `ST_Contains`). Keempat koordinat wajib valid agar filter spasial aktif. |

**Respons `200 OK`**:
```json
{
  "success": true,
  "count": 1,
  "data": [ /* ListingItem[] (slim card fields) */ ]
}
```
> **Fallback Mock Terfilter**: Apabila database offline atau tabel `listings` belum tersedia, endpoint memfilter `BACKEND_MOCK_LISTINGS` secara penuh berdasarkan seluruh `filters` dan `bounds` yang dikirim.

---

### `GET /api/v1/listings/categories`
Mengembalikan jumlah unit aktif untuk seluruh 8 kategori properti (`Apartemen`, `Rumah`, `Kost`, `Vila`, `Ruko`, `Kantor`, `Gudang`, `Tanah`).

---

### `GET /api/v1/listings/:slug`
Mengambil detail lengkap satu `Listing` berdasarkan `slug` unik (termasuk `description`, `specs`, `amenities`, `payment_methods`, dan seluruh `images`). Mengembalikan `404` jika tidak ditemukan.

---

### `POST /api/v1/listings` *(Memerlukan Autentikasi — `requireAuth`)*
Mendaftarkan `Listing` baru dalam transaksi Prisma (otomatis `approval_status: "PENDING"`, `is_available: false`, mengisi geometri PostGIS `location`, dan mengikat `owner_id`/`owner_email` dari sesi pengguna aktif kecuali role `ADMIN`/`SUPER_ADMIN`).

- **Field Wajib**: `title`, `price` (>= 0), `property_type`, `address`, `district`, `city`, `latitude` (`-90..90`), `longitude` (`-180..180`).
- **Respons**: `201 Created` jika berhasil, `401 Unauthorized` jika belum login, `400 Bad Request` jika validasi gagal.

---

## 4. Modul Fasilitas Sekitar (`/api/v1/properties` & `/api/properties`)

Sumber: [backend/src/modules/properties/properties.routes.ts](../backend/src/modules/properties/properties.routes.ts)

### `GET /api/v1/properties/nearby-amenities`
Mengambil daftar `Amenity` (`TRANSPORT`, `EDUCATION`, `HEALTH`, `WORSHIP`, `SHOPPING`) di sekitar koordinat properti.

- **Query Params**:
  - `lat` (wajib, `-90..90`)
  - `lng` (wajib, `-180..180`)
  - `radius` (opsional, angka positif; otomatis di-clamp ke rentang `100–5000` meter, default `1000` meter; mengembalikan `400` jika bukan angka positif)
  - `listing_id` atau alias `listingId` (opsional; disertakan pada kunci cache agar cache antar properti tidak tertukar)
- **Resolusi**: Server Cache (TTL 1 jam, per `listingId + lat + lng + radius`) -> DB `nearby_amenities` -> OpenStreetMap Overpass API (timeout `1800ms`, maks 20 POI) -> Fallback Geospatial Tapak.

### `POST /api/v1/properties/nearby-amenities` *(Memerlukan Autentikasi & Otorisasi Pemilik)*
Menyimpan/mengganti daftar `nearby_amenities` untuk sebuah listing dalam transaksi Prisma dan menginvalidasi cache terkait.

- **Body Wajib**: `{ "listing_id": string, "amenities": Array<AmenityPayload> }` (menerima alias `listingId`).
- **Otorisasi**: Hanya pemilik listing (`owner_id`/`owner_email` sesuai sesi) atau `ADMIN`/`SUPER_ADMIN`. Mengembalikan `401` (belum login), `403` (bukan pemilik), `404` (listing tidak ditemukan), atau `500` bila penyimpanan ke basis data gagal (tidak menelan error DB).

---

## 5. Modul Belum Memiliki Endpoint Backend (*API Coverage Gap*)

Meskipun tabel/model terkait sudah tersedia di `backend/prisma/schema.prisma` dan halaman UI-nya sudah ada di `frontend/src/pages/`, endpoint REST API backend untuk modul berikut **belum diimplementasikan** (saat ini masih menggunakan state/mock di sisi klien):

- **Owner Listing Management**: `PUT`/`PATCH`/`DELETE /api/v1/listings/:id`, daftar listing milik owner berdasarkan sesi login, dan upload media gambar (`/uploads`).
- **Super Admin Moderation & CMS**: Moderasi `Listing` (approve/reject), manajemen `User`, pengaturan beranda, branding, kontak support, dan manajemen artikel.
- **Subscription & Payment**: Pembuatan order pembayaran (Nicepay/QRIS/VA/e-Wallet), webhook callback status `PaymentStatus`, serta aktivasi/pengecekan kuota `Subscription`.
- **AdBooking**: Pemesanan slot iklan (`BILLBOARD_HOME`, `PROMO_POPUP`), penjadwalan aktif, dan moderasi `AdBooking`.
