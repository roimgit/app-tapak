# Domain Docs

Panduan bagi agent untuk mengonsumsi dokumentasi domain proyek **Tapak. Real Estate Platform**.

## Sebelum Eksplorasi Kode, Baca Dokumen Ini:

- **`GLOSSARY.md`** di root repository: Definisi konsep dan kosakata domain (Listing, VerificationTier, TransactionType, CertificateType, MaintenanceFee, SpatialEnvelope, dll.).
- **`docs/adr/`**: Architecture Decision Records (ADR). Wajib membaca ADR yang relevan sebelum merancang atau mengubah arsitektur modul.

## Struktur File Domain

Format *single-context*:

```text
/
├── GLOSSARY.md
├── docs/adr/
│   └── 0001-decoupled-monorepo-postgis.md
├── docs/agents/
│   ├── domain.md
│   ├── issue-tracker.md
│   └── triage-labels.md
├── frontend/          # React 19 + Vite + Tailwind CSS v4
└── backend/           # Express + TypeScript + Prisma (PostGIS)
```

## Gunakan Kosakata Baku dari Glossary

Saat menghasilkan output nama entitas, skema basis data, tiket implementasi, hipotesis bug, atau nama fungsi:
- Gunakan terminologi baku yang tertera di `GLOSSARY.md`.
- Dilarang membuat istilah sinonim liar yang tidak tercantum dalam glosarium.

## Deteksi Konflik ADR

Jika solusi atau perubahan kode yang diajukan bertentangan dengan ADR yang sudah ada, laporkan kontradiksi tersebut secara eksplisit sebelum melakukan modifikasi.
