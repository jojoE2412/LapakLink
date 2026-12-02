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
galeri foto, video, atau tema. Perubahan disimpan saat dikirim. Ketik `/batal`
untuk membatalkan proses yang sedang berjalan.

Perintah bot: `/start` atau `/buatweb` untuk mulai, `/profil` untuk melihat semua
profil milik akun Telegram Anda, `/edit` untuk mengubah profil, `/hapusprofile`
untuk menghapus profil setelah konfirmasi, `/batal` untuk
membatalkan proses, dan `/help` untuk melihat panduan. Bot menampilkan daftar
perintah saat mulai, saat menerima perintah yang tidak dikenal, atau saat
menerima pesan biasa ketika tidak ada proses yang sedang berjalan.

## Struktur kode

- `bot.js`: inisialisasi Telegram, Supabase, dan handler.
- `src/handlers/`: alur perintah awal, callback tombol, dan pesan.
- `src/services/`: upload media dan penyimpanan profil.
- `src/themes.js`: pilihan tema dan keyboard Telegram.
- `src/sessions.js`, `src/helpers.js`: sesi dan fungsi bantu.

Jalankan tes dengan `npm test`.
