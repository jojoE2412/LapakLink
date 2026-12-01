import Link from 'next/link';

export default function BusinessNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 p-6 text-stone-900">
      <section className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-bold uppercase tracking-widest text-amber-700">LapakLink</p>
        <h1 className="mt-3 text-2xl font-bold">Profil usaha tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          Tautan mungkin salah atau profil usaha ini sudah tidak tersedia.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-700"
        >
          Kembali ke beranda
        </Link>
      </section>
    </main>
  );
}
