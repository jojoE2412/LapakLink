# LapakLink Bot

Bot Telegram untuk mengumpulkan data profil UMKM dan menyimpannya ke Supabase.

## Persiapan di komputer baru

Gunakan Node.js 20.9 atau lebih baru (disarankan Node.js 22 LTS). `npm` sudah
disertakan bersama Node.js.

Di PowerShell:

```powershell
cd LapakLink-Bot
npm ci
Copy-Item .env.example .env
```

Isi `.env` dengan kredensial milik lingkungan Anda, lalu jalankan:

```powershell
npm test
npm start
```

Jangan pernah commit `.env`. File ini berisi token bot dan secret Supabase.

## Konfigurasi

Salin `.env.example` menjadi `.env`, lalu isi `TELEGRAM_BOT_TOKEN`,
`SUPABASE_URL`, dan `SUPABASE_SERVICE_ROLE_KEY`. `BASE_URL` bersifat opsional.
Bot memerlukan service-role/secret key karena mengelola profil langsung di
server. Simpan key ini hanya di lingkungan server; jangan pernah memakai
`anon`/publishable key atau menaruhnya di kode frontend.

Jika Supabase mengembalikan `permission denied for table businesses`, jalankan
`sql/grant_businesses_bot_permissions.sql` melalui Supabase SQL Editor. Skrip itu
hanya memberi izin `SELECT`, `INSERT`, dan `UPDATE` kepada `service_role`, bukan
role publik `anon`.

Setelah data profil dan media dikirim, bot meminta pengguna memilih satu dari tujuh tema. Pilihan disimpan di kolom `businesses.theme` dan digunakan oleh halaman profil web.

Gunakan `/edit` untuk memilih profil usaha milik Anda dan mengubah nama, deskripsi,
alamat, link Google Maps, jam operasional, kisaran harga/tarif, nomor WhatsApp,
galeri foto, video, atau tema. Perubahan disimpan saat dikirim. Setelah
menekan `Selesai edit`, teks profil dan jadwal dirapikan kembali dengan
OpenRouter. Ketik `/batal` untuk membatalkan proses yang sedang berjalan.

Perintah bot: `/start` atau `/buatweb` untuk mulai, `/profil` untuk melihat semua
profil milik akun Telegram Anda, `/edit` untuk mengubah profil, `/hapusprofile`
untuk menghapus profil setelah konfirmasi, `/batal` untuk
membatalkan proses, dan `/help` untuk melihat panduan. Bot menampilkan daftar
perintah saat mulai, saat menerima perintah yang tidak dikenal, atau saat
menerima pesan biasa ketika tidak ada proses yang sedang berjalan.

## Deploy webhook melalui Vercel (cara untuk proyek ini)

Webhook Telegram berjalan sebagai Next.js Function di proyek `lapaklink-web`;
bot tidak perlu dijalankan sebagai proses polling 24 jam. Handler yang sama
dipakai dan sesi percakapan disimpan di Supabase `bot_sessions` agar tahap chat
tetap tersambung antar-invocation.

1. Di Supabase SQL Editor jalankan `sql/create_bot_sessions.sql`,
   `sql/grant_businesses_bot_permissions.sql`, dan
   `sql/add_ai_enriched_profile.sql`.
2. Hubungkan repository ke Vercel dengan **Root Directory** `lapaklink-web`.
   Di Project Settings → Build and Deployment → Root Directory, aktifkan
   **Include source files outside of the Root Directory in the Build Step**,
   karena app menggunakan package bot lokal `../LapakLink-Bot`.
3. Tambahkan environment variables untuk Production: `TELEGRAM_BOT_TOKEN`,
   `TELEGRAM_WEBHOOK_PATH`, `TELEGRAM_WEBHOOK_SECRET`, `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, dan `NEXT_PUBLIC_SITE_URL` (URL HTTPS produksi).
   Tambahkan juga `OPENROUTER_API_KEY` dan `OPENROUTER_MODEL` untuk pemrosesan
   hasil AI saat profil dibuat atau selesai diedit.
   Path dan secret harus berbeda, acak, dan masing-masing berisi 24–200 karakter
   huruf/angka/`_`/`-`. Jangan commit nilainya.
4. Redeploy proyek setelah mengatur variabel.
5. Isi `.env` lokal di folder bot dengan token yang sama, `NEXT_PUBLIC_SITE_URL`
   (atau `BASE_URL`), `TELEGRAM_WEBHOOK_PATH`, dan `TELEGRAM_WEBHOOK_SECRET`,
   lalu jalankan:

   ```powershell
   cd LapakLink-Bot
   node scripts/register-webhook.js
   ```

Script mendaftarkan URL
`https://domain-anda/api/telegram/<TELEGRAM_WEBHOOK_PATH>` ke Telegram.
Endpoint GET tersebut memberi respons health check. Untuk pengembangan lokal,
hentikan polling sebelum mendaftarkan webhook: satu token bot tidak bisa aktif
di polling dan webhook bersamaan.

Route Function memiliki batas waktu 60 detik; permintaan OpenRouter dibatasi
hingga 20 detik. Jika AI gagal atau timeout, bot tetap menyimpan profil dengan
data asli. Handler media menunggu upload Telegram dan Supabase, jadi uji unggah
foto/video di deployment dan lihat log Function Vercel jika ada kendala.

## Deploy bot sebagai layanan Node.js terpisah (opsi lama)

Website tetap di-deploy ke Vercel. Jalankan bot sebagai layanan Node.js terpisah
yang memiliki alamat HTTPS publik, misalnya Render Web Service. Atur Root
Directory ke `LapakLink-Bot`, Build Command ke `npm ci`, dan Start Command ke
`npm start`. Render menyediakan `PORT` dan `RENDER_EXTERNAL_URL` otomatis.

Tambahkan environment variables berikut di pengaturan layanan bot:

- `BOT_MODE=webhook`
- `TELEGRAM_BOT_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `TELEGRAM_WEBHOOK_PATH`: token acak 24–200 karakter, huruf/angka/`_`/`-`
- `TELEGRAM_WEBHOOK_SECRET`: token acak terpisah dengan format yang sama
- `BASE_URL`: alamat website produksi Vercel untuk membuat tautan profil
- `WEBHOOK_BASE_URL`: opsional jika `RENDER_EXTERNAL_URL` tidak tersedia

Saat proses bot mulai, bot mendaftarkan URL webhook ke Telegram. Server
memeriksa header rahasia Telegram sebelum meneruskan update ke handler yang
sudah ada. Endpoint `/healthz` tersedia untuk health check. Jangan gunakan
nilai `TELEGRAM_WEBHOOK_PATH` atau `TELEGRAM_WEBHOOK_SECRET` yang sama, dan
jangan masukkan kredensial tersebut ke Git.

Polling tetap menjadi mode default untuk pengembangan lokal. Jika bot sudah
berjalan dengan polling menggunakan token yang sama, hentikan proses itu sebelum
menjalankan layanan webhook. Satu token bot tidak dapat menerima update lewat
polling dan webhook pada waktu yang sama.

## Struktur kode

- `bot.js`: inisialisasi Telegram, Supabase, dan handler.
- `src/handlers/`: alur perintah awal, callback tombol, dan pesan.
- `src/services/`: upload media dan penyimpanan profil.
- `src/themes.js`: pilihan tema dan keyboard Telegram.
- `src/sessions.js`, `src/helpers.js`: sesi dan fungsi bantu.

Jalankan tes dengan `npm test`.
