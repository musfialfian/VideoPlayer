# Panduan Encode Video (720p, +faststart)

Tujuan: file MP4 kecil (~1,5–2 Mbps) yang ringan diputar di HP dan bisa langsung
mulai sebelum seluruh file terunduh (`+faststart`).

## Prasyarat

Pasang ffmpeg di komputer Anda:

- **Windows:** `winget install Gyan.FFmpeg`
- **macOS:** `brew install ffmpeg`
- **Linux (Debian/Ubuntu):** `sudo apt install ffmpeg`

Cek dengan `ffmpeg -version`.

## Perintah encode ke 720p

```bash
ffmpeg -i input.mkv \
  -vf "scale=-2:720" \
  -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 23 -preset medium \
  -maxrate 2000k -bufsize 4000k \
  -c:a aac -b:a 128k -ac 2 \
  -movflags +faststart \
  output-720p.mp4
```

Penjelasan singkat:

| Opsi | Arti |
|---|---|
| `scale=-2:720` | tinggi 720px, lebar menyesuaikan rasio (harus genap) |
| `-crf 23` | kualitas vs ukuran; 21–24 wajar untuk 720p |
| `-maxrate 2000k` | batas bitrate agar tidak membengkak |
| `-c:a aac -b:a 128k` | audio stereo 128 kbps |
| `-movflags +faststart` | metadata di depan file → mulai cepat |

## Poster & backdrop

Poster (2:3) dan backdrop (16:9) bisa diambil dari frame video:

```bash
# poster 2:3 (potong tengah)
ffmpeg -ss 00:00:10 -i output-720p.mp4 -frames:v 1 -vf "scale=600:900:force_original_aspect_ratio=increase,crop=600:900" poster.jpg

# backdrop 16:9
ffmpeg -ss 00:00:10 -i output-720p.mp4 -frames:v 1 -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720" backdrop.jpg
```

## Catatan biaya

Selalu hapus file sumber 1080p/4K setelah encode. Yang disimpan di storage hanya
versi 720p. Dengan R2, penonton tidak menambah biaya transfer (zero egress).
