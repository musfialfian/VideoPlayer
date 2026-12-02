# OPS — Backup, Media & Biaya

Panduan operasional singkat untuk LAYAR. Jalankan checklist ini secara berkala
(mis. tiap awal bulan) dan sebelum perubahan besar.

## Apa yang perlu di-backup

| Data | Lokasi (development) | Lokasi (produksi R2) | Ikut ter-backup? |
|---|---|---|---|
| Katalog (video, genre, relasi, tayangan) | `data/layar.db` | Cloudflare D1 (saat deploy) | Ya, lewat backup DB |
| File video/poster/backdrop | `data/uploads/` | Bucket R2 (`videos/`, `posters/`, `backdrops/`) | **Tidak otomatis** — harus disalin terpisah |
| Konfigurasi rahasia | `.env.local` (git-ignored) | Environment Variables di Cloudflare | Tidak — simpan di password manager |

> **Penting:** video di R2 **tidak** ikut ter-backup oleh export database. Database
> hanya menyimpan key file (`videos/<id>.mp4`). Kalau bucket hilang tanpa salinan,
> video tidak bisa dipulihkan.

## Backup database lokal (SQLite)

Jalankan saat server **sedang hidup** pun aman — perintah ini memakai API backup
SQLite, bukan menyalin file mentah (menyalin `data/layar.db` dengan `cp` saat
server hidup bisa menghasilkan salinan tanpa isi WAL).

```bash
mkdir -p backups
node -e "const D=require('better-sqlite3');const db=new D('data/layar.db',{readonly:true});db.backup('backups/layar-'+new Date().toISOString().slice(0,10)+'.db').then(()=>{db.close();console.log('ok')})"
```

Kalau `sqlite3` CLI tersedia:

```bash
sqlite3 data/layar.db ".backup 'backups/layar-$(date +%F).db'"
```

Cek hasilnya:

```bash
node -e "const D=require('better-sqlite3');const db=new D('backups/layar-2026-12-02.db',{readonly:true});console.log(db.prepare('select count(*) n from videos').get());db.close()"
```

### Restore

```bash
# 1. hentikan dev server / proses Node yang memakai DB
# 2. ganti file database dan bersihkan sisa WAL
cp backups/layar-2026-12-02.db data/layar.db
rm -f data/layar.db-wal data/layar.db-shm
# 3. jalankan ulang server
npm run dev
```

## Backup media lokal

```bash
tar -czf backups/layar-media-$(date +%F).tar.gz data/uploads
```

Salin hasilnya ke luar mesin ini (drive eksternal / object storage lain).

## Saat pindah ke Cloudflare (D1 + R2)

Database D1:

```bash
# export penuh ke SQL
npx wrangler d1 export layar-db --remote --output=backups/d1-$(date +%F).sql

# restore ke database baru
npx wrangler d1 execute layar-db --remote --file=backups/d1-2026-12-02.sql
```

Bucket R2 (S3-compatible; butuh kredensial R2):

```bash
# sinkronkan bucket ke folder lokal
aws s3 sync s3://$R2_BUCKET ./backups/r2 --endpoint-url "https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com"

# atau dengan rclone
rclone sync r2:$R2_BUCKET ./backups/r2
```

## Memantau pemakaian & biaya

Angka di bawah adalah patokan (verifikasi ulang di dashboard Cloudflare sebelum
mengambil keputusan anggaran).

- **R2:** gratis 10 GB storage; $0,015/GB-bulan setelahnya; **egress $0**.
  Contoh: 20 jam konten 720p ≈ 16 GB ≈ **$0,24/bulan**.
- **D1 & Workers:** free tier cukup untuk katalog skala kecil.
- **Ambang peringatan:** pasang alarm di dashboard bila storage > **100 GB**
  (≈ $1,35/bulan) dan periksa file yatim (video tanpa baris database).

Cek cepat ukuran media lokal:

```bash
du -sh data/uploads
```

Cek file video yang tidak lagi dipakai baris database:

```bash
node -e "const D=require('better-sqlite3');const db=new D('data/layar.db',{readonly:true});const keys=new Set(db.prepare('select video_key k from videos').all().map(r=>r.k));const fs=require('fs'),path=require('path');const dir='data/uploads/videos';for(const f of fs.readdirSync(dir)){if(!keys.has('videos/'+f))console.log('yatim:',f)}db.close()"
```

## Checklist bulanan

- [ ] Backup DB ke `backups/` dan salin keluar mesin.
- [ ] Backup `data/uploads/` atau sinkronkan bucket R2.
- [ ] Cek pemakaian storage R2 dan file yatim.
- [ ] Pastikan `ADMIN_PASSWORD` masih kuat dan tidak ada secret di repo (`git status` bersih).
- [ ] Uji satu pemutaran video dari HP dan satu login admin.
