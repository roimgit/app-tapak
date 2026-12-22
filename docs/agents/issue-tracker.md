# Issue Tracker: Local Markdown & GitHub Integration

Repositori ini menggunakan sistem pelacakan issue/fitur berbasis file Markdown lokal di direktori `.scratch/` dengan sinkronisasi opsional ke GitHub Issues.
(Remote repository: `https://github.com/roimgit/app-tapak.git`)

## Konvensi Direktori & Penamaan

- Satu fitur per direktori: `.scratch/<feature-slug>/`
- Spesifikasi fitur disimpan di: `.scratch/<feature-slug>/spec.md`
- Tiket implementasi disimpan sebagai file terpisah: `.scratch/<feature-slug>/issues/<NN>-<slug>.md` (penomoran mulai dari `01`, `02`, dst., dilarang menggabungkan semua tiket dalam satu file).
- Status triage dicatat di bagian atas setiap file issue (misal `Status: ready-for-agent`).
- Diskusi dan riwayat komentar ditambahkan di bagian bawah file dengan heading `## Comments`.

## Publikasi ke Issue Tracker

Ketika skill menginstruksikan "publish to the issue tracker":
Buat file baru di bawah `.scratch/<feature-slug>/issues/`.

## Pengambilan Tiket

Ketika skill menginstruksikan "fetch the relevant ticket":
Baca file tiket pada path yang direferensikan atau dari nomor urut tiket.

## Konvensi Wayfinder (`/wayfinder`)

- **Map File**: `.scratch/<effort>/map.md` (Catatan, Decisions-so-far, dan Fog).
- **Child Ticket**: `.scratch/<effort>/issues/<NN>-<slug>.md` dengan pertanyaan/tugas spesifik.
  - Header: `Type:` (`research`/`prototype`/`grilling`/`task`), `Status:` (`claimed`/`resolved`), `Blocked by: NN, NN`.
- **Eksekusi Tiket**:
  1. Cari tiket `open`, `unblocked`, dan belum di-`claimed`.
  2. Ubah `Status: claimed` sebelum memulai pekerjaan.
  3. Selesaikan tugas, tulis jawaban di bawah heading `## Answer`, lalu ubah `Status: resolved`.
  4. Perbarui `map.md` pada bagian `Decisions-so-far`.
