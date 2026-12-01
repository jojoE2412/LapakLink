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

Jalankan server pengembangan:

```powershell
npm run dev
```

Buka http://localhost:3000. Untuk memeriksa versi produksi, jalankan
`npm run build`, lalu `npm start`.

Jangan commit `.env.local`. File tersebut diabaikan Git; `.env.example` hanya
berisi nama variabel dan contoh nilai, bukan kredensial.
