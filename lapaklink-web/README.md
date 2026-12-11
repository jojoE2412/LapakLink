# LapakLink Web

Halaman profil publik UMKM LapakLink.

## Menjalankan di komputer baru

Gunakan Node.js 20.9 atau lebih baru (disarankan Node.js 22 LTS). `npm` sudah
disertakan bersama Node.js.

Di PowerShell:

```powershell
cd lapaklink-web
npm ci
Copy-Item .env.example .env.local
```

Isi `.env.local` dengan URL Supabase dan **anon/publishable key** (bukan
service-role/secret key):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-key
```

`SUPABASE_SERVICE_ROLE_KEY` adalah opsional untuk menyimpan enrichment profil
lama dari halaman server. Jika digunakan, isi hanya di `.env.local`/Vercel
Environment Variables dan jangan pernah beri awalan `NEXT_PUBLIC_`.

Jalankan server pengembangan:

```powershell
npm run dev
```

Buka http://localhost:3000. Untuk memeriksa versi produksi, jalankan
`npm run build`, lalu `npm start`.

Jangan commit `.env.local`. File tersebut diabaikan Git; `.env.example` hanya
berisi nama variabel dan contoh nilai, bukan kredensial.

## Pengayaan teks profil dengan OpenRouter

Jadwal, tarif, alamat, deskripsi, dan ringkasan profil diproses oleh OpenRouter
melalui API server-side yang kompatibel dengan OpenAI saat profil dibuat atau
diselesaikan setelah diedit melalui Bot Telegram. Hasilnya disimpan di
`businesses.ai_enriched_profile`; data input asli tetap di kolom masing-masing.
Isi variabel berikut di `.env.local` untuk development dan di **Vercel → Project
Settings → Environment Variables** untuk deployment:

```env
OPENROUTER_API_KEY=your-server-only-openrouter-api-key
OPENROUTER_MODEL=openrouter/free
```

Jangan beri awalan `NEXT_PUBLIC_` pada variabel AI dan jangan commit key.
Tanpa `OPENROUTER_API_KEY` atau jika API gagal/timeout, profil tetap tampil
memakai teks asli dari Supabase; tidak ada template kalimat pengganti.
Kesalahan provider dicatat di server console dan proses pembuatan link tetap
berjalan. Halaman publik membaca hasil tersimpan terlebih dahulu. Profil lama
tanpa hasil tersimpan mencoba enrichment dengan timeout maksimum 6 detik dan
menyimpan hasilnya jika `SUPABASE_SERVICE_ROLE_KEY` tersedia.

Data profil yang diperlukan untuk pemformatan dan pengayaan dikirim ke
OpenRouter. Tautan dan nomor kontak di dalam teks dihapus sebelum dikirim;
nomor WhatsApp, tautan peta, dan media/foto/video tidak dikirim.

Jalankan migrasi berikut di Supabase SQL Editor (atau file
`../LapakLink-Bot/sql/add_ai_enriched_profile.sql`) sebelum deploy agar hasil AI
bisa disimpan:

```sql
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS ai_enriched_profile jsonb;
```
