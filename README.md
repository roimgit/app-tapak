# Tapak. — Platform Properti Modern

Arsitektur aplikasi terpisah (**Decoupled Monorepo**):
- **Frontend**: React 19 + Vite 8 + Tailwind CSS 4 + React Router v7 (`frontend/`)
- **Backend**: Express.js + Prisma ORM (PostgreSQL & PostGIS) + TypeScript (`backend/`)

---

## Dokumentasi Lengkap

- **Indeks Dokumentasi**: [docs/README.md](./docs/README.md)
- **Panduan Pengembangan Lokal**: [docs/local-development.md](./docs/local-development.md)
- **Arsitektur Sistem**: [docs/architecture.md](./docs/architecture.md)
- **Skema Basis Data & PostGIS**: [docs/database.md](./docs/database.md)
- **Kontrak REST API**: [docs/api.md](./docs/api.md)
- **Glosarium Domain**: [GLOSSARY.md](./GLOSSARY.md)

---

## Menjalankan Aplikasi (Development)

### 1. Jalankan Seluruh Proyek dari Root

```bash
# Menjalankan Backend Express (Port 5000)
npm run dev:backend

# Menjalankan Frontend Vite (Port 5173)
npm run dev:frontend
```

### 2. Atau Masuk ke Masing-Masing Folder

```bash
# Frontend (React + Vite)
cd frontend
npm run dev

# Backend (Express API)
cd backend
npm run dev
```

- **Frontend URL**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000` (terhubung otomatis lewat Vite Proxy di `/api`)

---

## Build Produksi & Typecheck

```bash
# Typecheck
npm run typecheck:frontend
npm run typecheck:backend

# Build
npm run build:frontend
npm run build:backend
```
