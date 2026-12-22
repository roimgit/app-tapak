# Panduan Pengembangan Lokal (Local Development)

Panduan ini menjelaskan langkah-langkah menyiapkan, menjalankan, dan memverifikasi proyek **Tapak.** secara lokal di mesin pengembangan.

---

## 1. Prasyarat

- **Node.js** v20+ dan **npm** v10+
- **PostgreSQL 15+** dengan ekstensi **PostGIS** aktif (via `docker-compose.yml` atau PostgreSQL lokal/cloud seperti Supabase/Neon)
- **Docker Desktop** (opsional, bila memakai `docker-compose.yml`)

---

## 2. Instalasi Dependensi & Generate Prisma Client

Jalankan dari root repositori (`app-tapak/`):

```bash
# 1. Pasang seluruh dependensi workspace (frontend & backend)
npm install

# 2. Pastikan Prisma Client ter-generate untuk backend
npm run postinstall --workspace=backend
```

---

## 3. Daftar Variabel Environment (Tanpa Nilai Rahasia)

Jangan pernah meng-commit file `.env*` atau nilai kredensial ke repositori Git.

### 3.1 `backend/.env` (Digunakan oleh Express + Prisma)
- `PORT` — Port server Express (default: `5000`)
- `NODE_ENV` — `development` atau `production`
- `FRONTEND_URL` — Daftar origin yang diizinkan oleh CORS (pisahkan koma), misal `http://localhost:5173`
- `FRONTEND_APP_URL` — URL frontend utama untuk redirect setelah OAuth (`http://localhost:5173`)
- `DATABASE_URL` — Connection string PostgreSQL utama/pooling
- `DIRECT_URL` — Direct connection string PostgreSQL untuk migrasi/push skema Prisma
- `ADMIN_EMAIL` — Email akun `SUPER_ADMIN`
- `ADMIN_PASSWORD` — Kata sandi akun `SUPER_ADMIN` (wajib diisi agar login Super Admin aktif; tidak ada fallback hardcoded)
- `SESSION_SECRET` — Kunci rahasia minimal 16 karakter untuk penandatanganan HMAC-SHA256 cookie sesi `tapak_session` (`HttpOnly`)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` — Kredensial Google OAuth 2.0 (opsional)
- `KAKAO_CLIENT_ID` — REST API Key dari aplikasi Kakao Developers (wajib jika mengaktifkan Login KakaoTalk)
- `KAKAO_CLIENT_SECRET` — Client Secret Kakao Login (opsional, isi hanya jika fitur Client Secret diaktifkan di konsol Kakao)
- `KAKAO_REDIRECT_URI` — URL callback Kakao OAuth (default `${FRONTEND_APP_URL}/api/auth/kakao/callback`)
- `KAKAO_SCOPES` — Daftar scope tambahan dipisah spasi/koma (opsional, misal `profile_nickname account_email`)
- `RESEND_API_KEY` — API key layanan email Resend (opsional)

### 3.2 `.env` (Root) & `frontend/.env`
Seluruh secret server-side dibatasi hanya di `backend/.env`. Pada arsitektur Vite SPA saat ini, file `.env` root dan `frontend/.env` hanya boleh memuat variabel publik berawalan `VITE_` jika dibutuhkan oleh browser.

### 3.3 Panduan Setup Login KakaoTalk (`developers.kakao.com`)
1. Masuk ke [Kakao Developers](https://developers.kakao.com) dan buat aplikasi baru (atau pilih aplikasi Tapak.).
2. Buka **App Settings -> App Keys**, salin **REST API Key** ke `KAKAO_CLIENT_ID` di `backend/.env`.
3. Buka **Product Settings -> Kakao Login**, aktifkan **Kakao Login**, lalu tambahkan **Redirect URI**:
   - Lokal: `http://localhost:5173/api/auth/kakao/callback`
   - Produksi: `https://<domain-anda>/api/auth/kakao/callback`
4. (Opsional) Pada **Product Settings -> Kakao Login -> Security**, jika mengaktifkan **Client Secret**, salin nilainya ke `KAKAO_CLIENT_SECRET` di `backend/.env`.
5. Pada **Consent Items**, aktifkan minimal **Nickname (`profile_nickname`)** dan opsional **Email (`account_email`)**; jika pengguna tidak membagikan email, backend otomatis membuat alamat internal deterministik `kakao_<id>@users.tapak.local`.

---

## 4. Menyiapkan PostgreSQL + PostGIS

### Opsi A: Docker Compose
```bash
docker compose up -d
```
Menjalankan container `tapak-db` (`postgis/postgis:15-3.3`) pada port `5432` (database `tapak`).

### Opsi B: PostgreSQL Lokal / Cloud
Pastikan PostgreSQL berjalan di port `5432` (atau sesuai `DATABASE_URL`) dengan ekstensi PostGIS aktif:
```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

### Sinkronisasi Skema Prisma ke Database
```bash
npm run db:push --workspace=backend
```

---

## 5. Menjalankan Aplikasi di Lokal

Buka dua terminal di root repositori (`app-tapak/`):

```bash
# Terminal 1 — Backend Express API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend React + Vite (http://localhost:5173)
npm run dev:frontend
```

---

## 6. Verifikasi Layanan & Kualitas Kode

### Verifikasi Endpoint Lokal
- **Health Check Backend**: `GET http://localhost:5000/health` -> pastikan mengembalikan `"status": "healthy"` dan `"database": "connected"`.
- **Frontend SPA**: buka `http://localhost:5173` -> pastikan HTTP `200`.
- **Vite Reverse Proxy ke Backend**: `GET http://localhost:5173/api/v1/listings/categories` -> pastikan meneruskan respons JSON dari `:5000`.

### Perintah Typecheck, Lint, dan Build
```bash
# Typecheck seluruh workspace (Frontend & Backend)
npm run typecheck

# Linter Frontend (oxlint)
npm run lint --workspace=frontend

# Build Produksi (Frontend & Backend)
npm run build
```

> **Kebijakan Git**: Jangan menjalankan `git push` secara otomatis; push ke remote dilakukan manual oleh owner.

---

## 7. Troubleshooting Cepat

| Gejala | Penyebab Umum | Solusi |
| :--- | :--- | :--- |
| `The table public.listings does not exist` di log backend | PostgreSQL terhubung, tetapi skema Prisma belum di-push ke database aktif | Jalankan `npm run db:push --workspace=backend` dengan `DATABASE_URL` & `DIRECT_URL` yang sesuai di `backend/.env`. |
| Frontend gagal memanggil `/api/*` | Server backend pada port `5000` belum berjalan | Jalankan `npm run dev:backend` dan cek `http://localhost:5000/health`. |
| Error PostGIS saat kueri peta | Ekstensi `postgis` belum aktif pada database target | Jalankan `CREATE EXTENSION IF NOT EXISTS postgis;`. |
| Error CORS dari browser | Origin lokal tidak masuk dalam `FRONTEND_URL` | Tambahkan `http://localhost:5173` pada `FRONTEND_URL` di `backend/.env`, lalu restart backend. |
