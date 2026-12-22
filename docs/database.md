# Dokumentasi Basis Data & PostGIS Tapak.

Dokumen ini mendokumentasikan skema basis data PostgreSQL + PostGIS pada [backend/prisma/schema.prisma](../backend/prisma/schema.prisma) beserta spesifikasi kueri spasial (`SpatialEnvelope`).

---

## 1. Aset Diagram & Presentasi ERD

Repositori menyediakan aset visualisasi skema basis data siap pakai di root dan `frontend/public/`:
- **Diagram ERD (Vector)**: [ERD-Database-Tapak.svg](../ERD-Database-Tapak.svg)
- **Diagram ERD (Raster)**: [ERD-Database-Tapak.png](../ERD-Database-Tapak.png)
- **ERD Interaktif HTML**: [erd-diagram.html](../erd-diagram.html)
- **Diagram Sistem Global**: [Diagram-Sistem-Global-Tapak.pdf](../Diagram-Sistem-Global-Tapak.pdf)
- **Presentasi Database**: [Presentasi-Database-Tapak.pptx](../Presentasi-Database-Tapak.pptx) (dihasilkan oleh [scripts/generate_database_presentation.py](../scripts/generate_database_presentation.py))

---

## 2. Daftar Enum Domain (6 Enum)

Terminologi mengikuti [GLOSSARY.md](../GLOSSARY.md):

| Enum | Nilai | Deskripsi |
| :--- | :--- | :--- |
| `VerificationTier` | `NONE`, `BRONZE`, `SILVER`, `GOLD` | Tingkat verifikasi kredibilitas `Listing`. |
| `TransactionType` | `DISEWAKAN`, `DIJUAL` | Jenis transaksi properti. |
| `CertificateType` | `SHM`, `SHGB`, `HGB`, `STRATA_TITLE`, `GIRIK`, `BELUM_BERSERTIFIKAT` | Status legalitas sertifikat properti `DIJUAL`. |
| `PriceStatus` | `NEGO`, `NETT` | Fleksibilitas negosiasi harga jual. |
| `AmenityCategory` | `TRANSPORT`, `EDUCATION`, `HEALTH`, `WORSHIP`, `SHOPPING` | Kategori fasilitas umum sekitar (`Amenity`). |
| `PaymentStatus` | `PENDING`, `SETTLED`, `EXPIRED`, `FAILED` | Status pembayaran transaksi `Subscription`. |

---

## 3. Model & Relasi Basis Data (6 Model)

### 3.1 `User` (tabel `users`)
Menyimpan akun pengguna, pemilik/agen properti, dan `SUPER_ADMIN`.
- **Kolom Kunci**: `id` (`cuid`), `email` (`unique`), `kakao_id` (`String? @unique`, identitas OAuth KakaoTalk), `name`, `phone`, `password_hash`, `role` (default `"USER"`), `is_verified` (default `false`), `created_at`, `updated_at`.
- **Relasi**: `1:N` ke `Listing`, `Subscription`, `Payment`, dan `AdBooking`.

### 3.2 `Listing` (tabel `listings`)
Entitas inti unit properti yang dipasarkan di Tapak.
- **Identitas & Harga**: `id` (`cuid`), `title`, `slug` (`unique`), `description`, `price` (`Decimal(15,2)`), `deposit` (`Deposit`), `maintenance_fee` (`MaintenanceFee`), `utility_estimate` (`UtilityEstimate`).
- **Klasifikasi & Legalitas**: `verification_tier` (`VerificationTier`), `transaction_type` (`TransactionType`), `certificate_type` (`CertificateType?`), `price_status` (`PriceStatus?`), `payment_methods` (`String[]`), `property_type`.
- **Fisik & Spesifikasi**: `bedrooms`, `bathrooms`, `area_sqm` (LB), `land_area_sqm` (LT), `specs` (`Json?`), `images` (`String[]`), `amenities` (`String[]`).
- **Lokasi & Spasial**: `address`, `district`, `city`, `latitude` (`Float`), `longitude` (`Float`), `location` (`Unsupported("geometry(Point, 4326)")?`).
- **Moderasi, Privasi & Kepemilikan**: `is_private`, `co_broking_enabled`, `co_broking_commission`, `is_available`, `approval_status` (`PENDING`/`APPROVED`/`REJECTED`), `rejection_reason`, `owner_id` (FK -> `users.id`, `onDelete: SetNull`), `owner_email`, `agent_name`, `agent_phone`.
- **Relasi**: `N:1` ke `User`, `1:N` ke `NearbyAmenity`.

### 3.3 `NearbyAmenity` (tabel `nearby_amenities`)
Daftar fasilitas umum terdekat untuk setiap `Listing`.
- **Kolom**: `id` (`uuid`), `listing_id` (FK -> `listings.id`, `onDelete: Cascade`), `category` (`AmenityCategory`), `name`, `distance`, `duration`, `latitude`, `longitude`, `created_at`.

### 3.4 `Subscription` (tabel `subscriptions`)
Paket langganan kuota listing milik `User`.
- **Kolom**: `id` (`cuid`), `user_id` (FK -> `users.id`, `onDelete: Cascade`), `package_name`, `quota_total`, `quota_used`, `start_date`, `end_date`, `is_active`, `created_at`, `updated_at`.
- **Relasi**: `N:1` ke `User`, `1:N` ke `Payment`.

### 3.5 `Payment` (tabel `payments`)
Catatan pembayaran transaksi (QRIS, VA BCA/Mandiri/BRI/BNI, GoPay, ShopeePay).
- **Kolom**: `id` (`cuid`), `user_id` (FK -> `users.id`, `onDelete: Cascade`), `subscription_id` (FK -> `subscriptions.id`, `onDelete: SetNull`), `order_id` (`unique`), `amount` (`Decimal(15,2)`), `payment_method`, `reference_no`, `qr_content`, `qr_url`, `va_number`, `status` (`PaymentStatus`).

### 3.6 `AdBooking` (tabel `ad_bookings`)
Pemesanan slot iklan (`BILLBOARD_HOME`, `PROMO_POPUP`) beserta alur moderasi.
- **Kolom**: `id` (`cuid`), `slot_type`, `user_id` (FK -> `users.id`, `onDelete: SetNull`), `owner_email`, `owner_name`, `title`, `tag`, `subtitle`, `image_url`, `target_url`, `cta_text`, `start_date`, `end_date`, `payment_source` (`PAID`/`PACKAGE_INCLUDED`), `amount_paid`, `status` (`PENDING`/`APPROVED`/`REJECTED`/`EXPIRED`), `rejection_note`, `is_active`.

---

## 4. Indeks Basis Data

Seluruh indeks yang didefinisikan pada `schema.prisma`:
- **`listings`**:
  - `(approval_status, is_available)` — filter utama listing aktif & terkurasi
  - `(city, district)` — pencarian berbasis wilayah administratif
  - `(price)` — penyaringan rentang harga
  - `(verification_tier)` — filter tingkat verifikasi
  - `(transaction_type)` — pemisahan sewa vs jual
  - `(owner_id)` — daftar listing milik pemilik
- **`nearby_amenities`**: `(listing_id)`, `(category)`
- **`subscriptions`**: `(user_id)`
- **`payments`**: `(user_id)`, `(status)`
- **`ad_bookings`**: `(slot_type, status)`, `(owner_email)`, `(user_id)`

> **Rekomendasi Spasial**: Tambahkan indeks GIST pada kolom `location` di PostgreSQL (`CREATE INDEX IF NOT EXISTS listings_location_gist_idx ON listings USING GIST (location);`) agar kueri `ST_Contains` berjalan dengan kompleksitas $O(\log N)$.

---

## 5. Spesifikasi Kueri Spasial PostGIS (`SpatialEnvelope`)

Sesuai [ADR 0001](./adr/0001-decoupled-monorepo-postgis.md) dan `backend/src/modules/listings/listings.service.ts`:
- **SRID**: `4326` (WGS 84 — format `longitude, latitude`).
- **Pembentukan Titik saat Insert Listing** (di dalam `prisma.$transaction`):
  ```sql
  UPDATE listings
  SET location = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
  WHERE id = $1;
  ```
- **Filter Bounding Box Peta** (`getListingsService` via `prisma.$queryRaw`):
  ```sql
  SELECT ...
  FROM listings
  WHERE is_available = true
    AND approval_status = 'APPROVED'
    AND location IS NOT NULL
    AND ST_Contains(
      ST_MakeEnvelope(minLng, minLat, maxLng, maxLat, 4326),
      location
    )
  ORDER BY created_at DESC
  LIMIT 50;
  ```
- **Batas Maksimum Hasil**: Dibatasi ketat `MAX_LISTING_LIMIT = 50` per permintaan untuk menjaga beban database dan payload jaringan.
