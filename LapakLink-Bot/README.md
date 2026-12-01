# LapakLink Bot

Bot Telegram untuk mengumpulkan data profil UMKM dan menyimpannya ke Supabase.

## Menjalankan

Isi `TELEGRAM_BOT_TOKEN`, `SUPABASE_URL`, `SUPABASE_KEY`, dan `BASE_URL` opsional di `.env`, lalu jalankan:

```bash
npm start
```

Setelah data profil dan media dikirim, bot meminta pengguna memilih satu dari tujuh tema. Pilihan disimpan di kolom `businesses.theme` dan digunakan oleh halaman profil web.

## Struktur kode

- `bot.js`: inisialisasi Telegram, Supabase, dan handler.
- `src/handlers/`: alur perintah awal, callback tombol, dan pesan.
- `src/services/`: upload media dan penyimpanan profil.
- `src/themes.js`: pilihan tema dan keyboard Telegram.
- `src/sessions.js`, `src/helpers.js`: sesi dan fungsi bantu.

Jalankan tes tema dengan `npm test`.
