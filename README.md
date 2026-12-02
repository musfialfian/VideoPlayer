# LAYAR

Situs streaming video mobile-first (dark cinematic) dengan katalog dari database sendiri.

## Status

- [x] **Stage 1** — Next.js + Tailwind + lucide-react, server lokal menyala
- [x] **Stage 2** — design token, komponen dasar, kerangka navigasi
- [x] **Stage 3** — fitur modular
  - [x] Fitur 1: katalog & beranda dari D1 (skema, migrasi, seed, skeleton, empty state)
  - [x] Fitur 2: halaman detail dari D1 (skeleton + not-found)
  - [x] Fitur 3: player + resume (HTTP Range stream, localStorage progres, baris Lanjut Nonton)
  - [x] Fitur 4: panel admin upload (proteksi ADMIN_SECRET, upload + daftar + edit metadata, redirect ke /admin/interactive)
  - [x] Fitur 5: pencarian dari database (GET /api/search?q=&genre=, fetch debounced di halaman Cari)
  - [x] Fitur 6: PWA (manifest, service worker, halaman /offline) + hitungan tayangan
- [x] **Stage 4** — QA & polish
- [x] **Stage 5** — deploy ke Cloudflare (Workers + D1 + R2)
- [ ] **Stage 6** — backup, monitoring, dokumentasi

## Menjalankan lokal

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # cek build produksi (Next.js saja)
```

`next dev` sudah memakai binding lokal dari `freebuff.wrangler.jsonc`
(`initOpenNextCloudflareForDev` di `next.config.ts`): D1 emulasi Wrangler,
bucket R2 lokal, dan binding `ASSETS`. Tidak ada langkah seed terpisah — saat
tabel `videos` masih kosong, `src/db/bootstrap.ts` membuat skema, mengisi
katalog contoh, dan menyalin klip demo ke R2 dari aset publik
`public/demo/sample.mp4`.

Mau melihat perilaku Worker yang sesungguhnya (D1 + R2 + assets):

```bash
npx next build
npx wrangler dev --config freebuff.wrangler.jsonc --port 8787 --ip 127.0.0.1
```

Pemutar:
- Route `GET /api/stream/[slug]` melayani objek R2 dengan HTTP Range (206/416).
  Jika `R2_PUBLIC_BASE_URL` terisi, request dialihkan (302) ke URL objek R2
  (mis. custom domain bucket).
- Progress tontonan tersimpan di `localStorage` (kunci `layar:progress:v1`), bukan
  tabel/akun, karena situs ini publik tanpa login. Disimpan tiap ~5 detik, saat
  pause, visibilitychange, dan pagehide; dibersihkan saat video selesai.
- Baris "Lanjut Nonton" di Beranda dan tombol "Lanjut tonton" di halaman detail
  dibaca dari localStorage.

## PWA & hitungan tayangan (Fitur 6)

- `src/app/manifest.ts` menyajikan `/manifest.webmanifest` (nama, ikon 192/512/maskable,
  `display: standalone`, warna latar/tema `#0B0B0D`). Berkas ikon ada di `public/icons/`.
- `public/sw.js` didaftarkan **hanya di build produksi** oleh
  `src/components/service-worker-register.tsx`:
  - navigasi: network-first, cadangan halaman `/offline` yang ikut di-precache;
  - `/_next/static/*` dan `/icons/*`: cache-first;
  - `/api/*` (termasuk stream video): tidak pernah di-cache.
- `/offline` adalah halaman statis cadangan saat perangkat tanpa koneksi.
- `POST /api/views/[slug]` dipanggil pemutar saat video benar-benar mulai berputar.
  Server menambah `videos.view_count`, mencatat baris `video_views`, dan men-dedupe
  sekali per perangkat per judul dalam 30 menit (`VIEW_WINDOW_MS`). Yang disimpan
  hanya hash SHA-256 dari IP + user-agent, bukan IP mentah.

## QA & polish (Stage 4)

- Semua elemen interaktif punya state hover/focus/active/disabled; target sentuh
  utama minimal 44px (tombol header, hapus pencarian, chip genre, tombol admin).
- `alert()`, `confirm()`, dan `prompt()` tidak dipakai. Notifikasi memakai toast,
  dan konfirmasi hapus film tampil inline di menu baris admin.
- Pencarian punya state loading (skeleton), kosong, dan gagal (tombol coba lagi).
  Panel admin punya skeleton, pesan galat muat, dan menyegarkan daftar setelah
  tambah/edit/hapus/publish.
- Animasi dan smooth scroll dimatikan saat `prefers-reduced-motion: reduce`.
- Kartu film tidak lagi menghapus focus ring global, jadi navigasi keyboard
  selalu terlihat.

Panel admin: set `ADMIN_SECRET`, lalu buka `/admin?admin_secret=<kunci>`.
Tanpa `ADMIN_SECRET`, `/admin` menampilkan status nonaktif. Kunci yang sama
dikirim ulang sebagai header `x-admin-secret` untuk setiap mutasi.

## Database

Katalog memakai Cloudflare D1 (binding `DB`), dialek SQLite.

```
src/db/
├─ schema.ts      # tabel: genres, videos, video_genres, video_views
├─ client.ts      # getDb(): Drizzle di atas binding D1
├─ bootstrap.ts   # skema + katalog contoh otomatis saat D1 masih kosong
├─ queries.ts     # query katalog untuk server component
└─ seed-data.ts   # isi katalog contoh
src/lib/
├─ cloudflare.ts  # tipe + akses binding (DB, FILES, ASSETS, ADMIN_SECRET)
├─ media.ts       # baca/tulis objek video di R2
└─ admin.ts       # pemeriksaan ADMIN_SECRET untuk route admin
drizzle/          # migrasi SQL hasil `npm run db:generate` (acuan skema)
```

`getDb()` membuat tabel dengan `IF NOT EXISTS` dan mengisi katalog contoh hanya
kalau tabel `videos` kosong, jadi deploy pertama tidak butuh langkah seed manual.
Kalau `schema.ts` berubah: jalankan `npm run db:generate` untuk memperbarui file
migrasi, lalu samakan perintah DDL di `src/db/bootstrap.ts` (D1 menolak SQL
multi-baris lewat `exec`, jadi satu statement satu baris).

Variabel lingkungan / secret:
- `ADMIN_SECRET` — mengaktifkan panel admin. Atur lewat Sites → Secrets untuk
deploy, atau `freebuff.wrangler.jsonc` / `.env.local` untuk lokal.
- `R2_PUBLIC_BASE_URL` — opsional; jika diisi, `/api/stream/[slug]` mengalihkan
ke URL objek R2 (mis. custom domain bucket) alih-alih streaming lewat binding.

`src/lib/playback.ts` — store progres localStorage (`layar:progress:v1`) dengan
bantuan `formatClock`, `isResumable`, dan `listContinueWatching`.

## Deploy Cloudflare (Stage 5)

- Runtime: **Cloudflare Workers** lewat adapter `@opennextjs/cloudflare`
(`npx opennextjs-cloudflare build`). Konfigurasi hasil generate ada di
`freebuff.wrangler.jsonc`; jangan diedit manual karena dibuat ulang saat publish.
- **D1** — binding `DB`; skema dibuat oleh `src/db/bootstrap.ts`.
- **R2** — binding `FILES` untuk berkas video. Upload panel admin menulis ke
`uploads/<uuid>.mp4`; klip demo disalin dari `public/demo/sample.mp4` ke
`demo/sample*.mp4` saat seed pertama.
- **Assets** — binding `ASSETS`, berisi hasil build statis.
- Tanpa `ADMIN_SECRET`, API admin menolak semua permintaan dari host publik
(401); panel hanya terbuka dari localhost saat pengembangan.
- Deploy/publish situs dilakukan dari panel Sites (atau alat Sites), bukan
`wrangler deploy` dengan kredensial lokal.

`src/lib/mock.ts` sekarang hanya export `GENRES` (hanya dipakai halaman Cari sebagai pilihan filter genre); data pencarian diambil dari `GET /api/search?q=&genre=`.

## Struktur

```
src/
├─ app/
│  ├─ layout.tsx          # shell mobile: max-w-640, ToastProvider, bottom nav
│  ├─ page.tsx            # Beranda: shell + Suspense skeleton
│  ├─ search/page.tsx     # Cari + filter genre (fetch debounced ke /api/search)
│  ├─ manifest.ts         # manifest PWA
│  ├─ offline/page.tsx    # cadangan saat offline
│  ├─ design/page.tsx     # halaman uji komponen
│  ├─ watch/[slug]/       # halaman detail film dari D1
│  ├─ api/views/[slug]/   # POST hitungan tayangan
│  └─ not-found.tsx       # halaman 404
├─ components/
│  ├─ home/               # hero, kerangka skeleton, isi katalog async, baris Lanjut Nonton
│  ├─ watch/               # detail film, skeleton, player (WatchPlayer)
│  ├─ ui/                # button, input, badge, skeleton, empty-state, toast
│  ├─ service-worker-register.tsx  offline-retry.tsx
│  └─ app-header.tsx  bottom-nav.tsx  movie-card.tsx  video-row.tsx  poster-art.tsx
lib/
├─ media.ts      # pemetaan video_key → berkas lokal / URL R2, guard path traversal
├─ playback.ts   # store progres localStorage (layar:progress:v1)
├─ mock.ts       # hanya export GENRES (pilihan filter genre di halaman Cari)
├─ utils/        # clsx, twMerge, cva, kustom className
└─ db/
```
