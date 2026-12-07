"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";

const themes = [
  { id: "charcoal-peach", name: "Charcoal Peach", note: "Charcoal, peach, cream; elegan dan hangat.", color: "#292522", accent: "#e5a88f", paper: "#f7f0e6" },
  { id: "lavender-blush", name: "Lavender Blush", note: "Lavender lembut dengan sentuhan premium.", color: "#38303c", accent: "#aa8ec2", paper: "#fbf8f5" },
  { id: "mocha-cream", name: "Mocha Cream", note: "Mocha dan cream, cozy seperti dessert.", color: "#735144", accent: "#b77c6d", paper: "#f5eee3" },
  { id: "sage-olive", name: "Sage Olive", note: "Sage dan olive yang segar dan natural.", color: "#46503c", accent: "#778566", paper: "#f4f2e8" },
  { id: "dusty-rose", name: "Dusty Rose", note: "Rose elegan untuk toko skincare modern.", color: "#492e33", accent: "#a25866", paper: "#fbf4ef" },
  { id: "burgundy-strawberry", name: "Burgundy Strawberry", note: "Burgundy berani dengan aksen strawberry.", color: "#571c31", accent: "#c54763", paper: "#f9eddf" },
  { id: "maroon-blush", name: "Maroon Blush", note: "Bakery eksklusif dengan maroon dan blush.", color: "#702d3b", accent: "#873d4c", paper: "#fbf3e8" },
];
const products = [
  { name: "Cloud Nine Latte", kind: "Minuman", price: 32000, image: "photo-1461023058943-07fcbe16d735", badge: "Favorit" },
  { name: "Strawberry Cream", kind: "Minuman", price: 35000, image: "photo-1556679343-c7306c1976bc", badge: "Baru" },
  { name: "Butter Croissant", kind: "Pastry", price: 28000, image: "photo-1555507036-ab1f4038808a", badge: "Bestseller" },
  { name: "Berry Shortcake", kind: "Dessert", price: 42000, image: "photo-1565958011703-44f9829ba187", badge: "Pilihan chef" },
];
const skincareProducts = [
  { name: "Dewdrop Hydrating Serum", kind: "Serum", price: 189000, image: "photo-1608248543803-ba4f8c70ae0b", badge: "Bestseller" },
  { name: "Cloud Cream Moisturizer", kind: "Pelembap", price: 215000, image: "photo-1556229010-6c3f2c9ca5f8", badge: "Baru" },
  { name: "Daily Glow Cleanser", kind: "Pembersih", price: 149000, image: "photo-1600185365483-26d7a4cc7519", badge: "Favorit" },
  { name: "Rosewater Face Mist", kind: "Perawatan", price: 125000, image: "photo-1601049541289-9b1b7bbbfe19", badge: "Pilihan" },
];
const bobaProducts = [
  { name: "Strawberry Cloud Boba", kind: "Milk tea", price: 28000, image: "photo-1558857563-b371033873b8", badge: "Favorit" },
  { name: "Brown Sugar Pearl", kind: "Milk tea", price: 30000, image: "photo-1556679343-c7306c1976bc", badge: "Bestseller" },
  { name: "Matcha Berry Float", kind: "Fresh tea", price: 32000, image: "photo-1515823064-d6e0c04616a7", badge: "Baru" },
  { name: "Mango Popping Tea", kind: "Fruit tea", price: 27000, image: "photo-1544145945-f90425340c7e", badge: "Segar" },
];
const bakeryProducts = [
  { name: "Rose Berry Celebration", kind: "Cakes", price: 285000, image: "photo-1578985545062-69928b1d9587", badge: "Bestseller" },
  { name: "Vanilla Cloud Cupcake", kind: "Desserts", price: 38000, image: "photo-1486427944299-d1955d23e34d", badge: "Favorit" },
  { name: "Butter Cookie Box", kind: "Cookies", price: 95000, image: "photo-1499636136210-6f4ee915583e", badge: "Baru" },
  { name: "Birthday Petit Cake", kind: "Birthday", price: 245000, image: "photo-1565958011703-44f9829ba187", badge: "Pilihan" },
];
const categories = [
  ["Minuman", "photo-1511920170033-f8396924c348"],
  ["Pastry", "photo-1555507036-ab1f4038808a"],
  ["Dessert", "photo-1565958011703-44f9829ba187"],
  ["Paket hadiah", "photo-1549465220-1a8b9238cd48"],
];
const imageUrl = (id: string, width = 900) => "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=" + width + "&q=85";
const rupiah = (amount: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
const subscribeTheme = (callback: () => void) => {
  window.addEventListener("storage", callback);
  window.addEventListener("lapaklink-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("lapaklink-theme-change", callback);
  };
};
const getSavedTheme = () => {
  const saved = window.localStorage.getItem("lapaklink-theme");
  return themes.some((item) => item.id === saved) ? saved as string : themes[0].id;
};
const getDefaultTheme = () => themes[0].id;

export default function Home() {
  const applied = useSyncExternalStore(subscribeTheme, getSavedTheme, getDefaultTheme);
  const [preview, setPreview] = useState(themes[0].id);
  const [selector, setSelector] = useState(false);
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<{ name: string; price: number }[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<{ name: string; kind: string; price: number; image: string; badge: string } | null>(null);
  const [notice, setNotice] = useState("");
  const activeThemeId = selector ? preview : applied;
  const theme = themes.find((item) => item.id === activeThemeId) || themes[0];
  const isSkin = activeThemeId === "dusty-rose";
  const isBoba = activeThemeId === "burgundy-strawberry";
  const isBakery = activeThemeId === "maroon-blush";
  const storeName = isSkin ? "lumière skin" : isBoba ? "berry boba" : isBakery ? "miette pâtisserie" : "ruang rasa";
  const catalog = isSkin ? skincareProducts : isBoba ? bobaProducts : isBakery ? bakeryProducts : products;
  const categorySet = isSkin ? [["Pembersih", "photo-1608248543803-ba4f8c70ae0b"], ["Serum", "photo-1556229010-6c3f2c9ca5f8"], ["Pelembap", "photo-1600185365483-26d7a4cc7519"], ["Perawatan", "photo-1601049541289-9b1b7bbbfe19"]] : isBoba ? [["Milk tea", "photo-1558857563-b371033873b8"], ["Fruit tea", "photo-1544145945-f90425340c7e"], ["Cheese foam", "photo-1556679343-c7306c1976bc"], ["Paket hemat", "photo-1515823064-d6e0c04616a7"]] : isBakery ? [["Cakes", "photo-1578985545062-69928b1d9587"], ["Desserts", "photo-1486427944299-d1955d23e34d"], ["Cookies", "photo-1499636136210-6f4ee915583e"], ["Birthday", "photo-1565958011703-44f9829ba187"]] : categories;
  const filtered = useMemo(() => catalog.filter((item) => (item.name + " " + item.kind).toLowerCase().includes(query.toLowerCase())), [query, catalog]);
  const bot = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "LapakLinkBot";
  const whatsapp = process.env.NEXT_PUBLIC_STORE_WHATSAPP_NUMBER || "6281200002021";
  const flash = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 2200); };
  const add = (item: { name: string; price: number }) => { setCartItems((items) => [...items, { name: item.name, price: item.price }]); flash("Produk ditambahkan ke keranjang"); };
  const cartTotal = cartItems.reduce((total, item) => total + item.price, 0);
  const orderText = encodeURIComponent("Halo, saya ingin memesan:\n" + cartItems.map((item) => "• " + item.name + " — " + rupiah(item.price)).join("\n") + "\nTotal: " + rupiah(cartTotal));
  const vars = { "--ink": theme.color, "--accent": theme.accent, "--paper": theme.paper } as React.CSSProperties;

  return <div className={"shop theme-" + activeThemeId} style={vars}>
    <div className="topline">Racikan hari ini, dibuat dengan hati <span>✳</span> Gratis ongkir untuk pesanan pertama</div>
    <header className="shop-nav">
      <a className="brand" href="#"><i>r.</i><span>{storeName}<small>{isSkin ? "BOTANICAL SKINCARE" : isBoba ? "BUBBLE TEA BAR" : isBakery ? "CAKES · DESSERTS" : "COFFEE · BAKEHOUSE"}</small></span></a>
      <nav><a href="#menu">Menu</a><a href="#cerita">Cerita kami</a><a href="#journal">Journal</a></nav>
      <div className="nav-actions"><label className="search">⌕ <input aria-label="Cari produk" placeholder="Cari menu..." value={query} onChange={(event) => setQuery(event.target.value)} /></label><button onClick={() => setCartOpen(true)}>Bag <b>{cartItems.length}</b></button><button className="choose" onClick={() => { setPreview(applied); setSelector(true); }}>✳ Pilih tema</button></div>
    </header>
    <main>
      <section className="shop-hero"><div className="hero-copy"><span className="eyebrow">✳ &nbsp; {isSkin ? "RITUAL PERAWATAN YANG LEMBUT" : isBoba ? "SEGAR, MANIS, DAN SERU" : isBakery ? "DIBUAT SEGAR SETIAP HARI" : "SEBUAH JEDA YANG MENYENANGKAN"}</span><h1>{isSkin ? <>Rawat kulit dengan <em>lembut.</em></> : isBoba ? <>Satu teguk,<br /><em>mood langsung naik.</em></> : isBakery ? <>Hari istimewa<br />layak dirayakan <em>manis.</em></> : <>Temukan rasa<br />yang terasa <em>seperti rumah.</em></>}</h1><p>{isSkin ? "Perawatan sederhana dengan bahan pilihan untuk kulit yang terasa nyaman." : isBoba ? "Bubble tea segar, buah pilihan, dan pearl yang dibuat kenyal setiap hari." : isBakery ? "Kue, pastry, dan hadiah manis untuk momen yang ingin dikenang." : "Kopi pilihan, pastry hangat, dan momen kecil yang ingin Anda ulangi lagi."}</p><div className="hero-links"><a className="primary" href="#menu">{isSkin ? "Jelajahi perawatan ↗" : isBakery ? "Pilih kue ↗" : "Jelajahi menu ↗"}</a><a href="#cerita">Cerita kami ↗</a></div><div className="proof"><b>4.9/5</b> dari 1.200+ pelanggan <strong>★★★★★</strong></div><small className="stamp">MADE<br />WITH CARE<br />EST. 2021</small></div><div className="hero-image"><Image src={imageUrl(isSkin ? "photo-1608248543803-ba4f8c70ae0b" : isBoba ? "photo-1558857563-b371033873b8" : isBakery ? "photo-1578985545062-69928b1d9587" : "photo-1442512595331-e89e73853f31", 1400)} alt={isSkin ? "Rangkaian produk perawatan kulit" : isBoba ? "Minuman bubble tea segar" : isBakery ? "Kue dekorasi untuk perayaan" : "Kopi dan pastry di meja"} width={1400} height={1000} priority /><span>{isSkin ? "Ritual harian, terasa istimewa" : isBoba ? "A little sip of happiness" : isBakery ? "Dibuat sepenuh hati" : "Ritual pagi, versi terbaik"}</span><b className="round-stamp">✳<small>Made<br />with care</small></b></div></section>
      <section className="shop-section"><div className="section-title"><div><span className="eyebrow">PILIHAN UNTUK SETIAP SUASANA</span><h2>{isSkin ? "Temukan ritual kulit Anda." : isBoba ? "Pilih rasa favoritmu." : isBakery ? "Manis untuk setiap momen." : "Mulai dari yang Anda suka."}</h2></div><a href="#menu">Lihat semua kategori ↗</a></div><div className="category-grid">{categorySet.map((item, index) => <a className={"category category-" + index} href="#menu" key={item[0]}><Image src={imageUrl(item[1], 700)} alt="" width={700} height={600} /><span><b>{item[0]}</b><small>{["12 pilihan", "08 pilihan", "06 pilihan", "04 pilihan"][index]}</small></span></a>)}</div></section>
      <section className="menu-section" id="menu"><div className="shop-section"><div className="section-title"><div><span className="eyebrow">{isSkin ? "PERAWATAN PILIHAN" : isBoba ? "DIRACIK SEGAR SETIAP HARI" : isBakery ? "FAVORIT DARI DAPUR KAMI" : "DIBUAT SEGAR, DISAJIKAN HANGAT"}</span><h2>{isSkin ? "Teman baik kulit Anda." : isBoba ? "Menu yang bikin ceria." : isBakery ? "Paling disukai pelanggan." : "Menu yang sedang dicintai."}</h2></div><a href="#menu">Semua pilihan ↗</a></div>{query && <p className="search-result">{filtered.length} hasil untuk “{query}”</p>}<div className="product-grid">{filtered.map((item) => <article className="product" key={item.name}><div className="product-image"><Image src={imageUrl(item.image)} alt={item.name} width={900} height={900} /><small>{item.badge}</small><button aria-label={"Tambah " + item.name} onClick={() => add(item)}>+</button></div><span className="product-kind">{item.kind}<b>★ 4.9</b></span><h3><button className="product-detail" onClick={() => setSelectedProduct(item)}>{item.name}</button></h3><div className="buy"><b>{rupiah(item.price)}</b><button onClick={() => add(item)}>Tambah ke bag +</button></div></article>)}</div>{!filtered.length && <p className="search-result">Belum ada menu yang cocok. Coba kata lain.</p>}</div></section>
      <section className="story-section" id="cerita"><div className="story-image"><Image src={imageUrl(isSkin ? "photo-1608248543803-ba4f8c70ae0b" : isBakery ? "photo-1555507036-ab1f4038808a" : "photo-1495474472287-4d71bcdd2085", 1100)} alt={isSkin ? "Produk perawatan kulit pilihan" : isBakery ? "Pastry yang baru selesai dipanggang" : "Barista menyiapkan kopi"} width={1100} height={1000} /></div><div><span className="eyebrow">CERITA {storeName.toUpperCase()}</span><h2>{isSkin ? <>Perawatan baik dimulai dari <em>bahan yang terpilih.</em></> : isBakery ? <>Setiap perayaan pantas punya <em>kue istimewa.</em></> : isBoba ? <>Kesegaran kecil untuk <em>hari yang ceria.</em></> : <>Kami percaya hal baik dimulai dari <em>bahan yang baik.</em></>}</h2><p>{isSkin ? "Kami memilih bahan yang terasa nyaman untuk rutinitas perawatan sehari-hari. Sederhana, lembut, dan dibuat dengan penuh perhatian." : isBakery ? "Dari adonan hingga hiasan akhir, setiap kue dibuat segar di dapur kami untuk menemani momen spesial Anda." : isBoba ? "Buah pilihan, teh yang diracik segar, dan pearl kenyal jadi teman menyenangkan kapan pun Anda butuh jeda." : "Biji kopi dari kebun pilihan, bahan lokal yang segar, dan waktu untuk membuat semuanya dengan benar. Sesederhana itu cara kami menyambut Anda."}</p><a className="primary" href="#journal">Kenali kami ↗</a><div className="stats"><span><b>12</b><small>mitra pilihan</small></span><span><b>100%</b><small>bahan pilihan</small></span><span><b>4 th</b><small>berbagi cerita</small></span></div></div></section>
      <section className="journal-section" id="journal"><div className="section-title"><div><span className="eyebrow">CATATAN DARI {storeName.toUpperCase()}</span><h2>{isSkin ? "Ritual kecil untuk kulit." : isBakery ? "Cerita manis dari dapur." : isBoba ? "Sedikit cerita, banyak rasa." : "Secangkir inspirasi."}</h2></div><a href="#journal">Baca journal ↗</a></div><div className="journal-grid">{[["photo-1498804103079-a6351b050096", "Ritual pagi yang membuat hari terasa lebih pelan"], ["photo-1509440159596-0249088772ff", "Rahasia croissant yang renyah sempurna"], ["photo-1445116572660-236099ec97a0", "Tempat kecil untuk mengisi ulang energi"]].map((item) => <a href="#journal" key={item[1]}><Image src={imageUrl(item[0], 850)} alt="" width={850} height={600} /><small>{storeName.toUpperCase()} · 5 MENIT BACA</small><b>{item[1]}</b><span>12 Oktober 2026 ↗</span></a>)}</div></section>
      <section className="newsletter"><div><span className="eyebrow">SURAT KECIL DARI KAMI</span><h2>Hal baik, langsung ke inbox.</h2><p>Menu musiman, cerita dapur, dan kejutan untuk pelanggan setia.</p></div><form onSubmit={(event) => { event.preventDefault(); flash("Terima kasih sudah bergabung!"); }}><input required type="email" placeholder="Alamat email Anda" aria-label="Alamat email" /><button>Gabung ↗</button></form></section>
    </main>
    <footer className="shop-footer"><div className="footer-columns"><div><a className="brand" href="#"><i>r.</i><span>{storeName}<small>{isSkin ? "BOTANICAL SKINCARE" : isBoba ? "BUBBLE TEA BAR" : isBakery ? "CAKES · DESSERTS" : "COFFEE · BAKEHOUSE"}</small></span></a><p>{isSkin ? "Perawatan kulit pilihan, dibuat untuk ritual yang terasa nyaman." : isBakery ? "Kue dan pastry yang dibuat segar untuk dibagi bersama." : isBoba ? "Minuman segar dan ceria, diracik khusus untukmu." : "Sudut nyaman untuk kopi baik, kudapan hangat, dan cerita bersama."}</p><a href="https://instagram.com/ruangrasa">Instagram ↗</a></div><div><b>JELAJAHI</b><a href="#menu">Menu kami</a><a href="#cerita">Tentang kami</a><a href="#journal">Journal</a></div><div><b>KUNJUNGI</b><span>Jl. Senopati No. 18</span><span>Jakarta Selatan</span><span>Setiap hari, 08.00–22.00</span></div><div><b>BUTUH BANTUAN?</b><a href={"https://t.me/" + bot} target="_blank" rel="noreferrer">Chat dengan kami ↗</a><a href="mailto:halo@ruangrasa.id">halo@ruangrasa.id</a><span>+62 812 0000 2021</span></div></div><div className="copyright"><span>© 2026 {storeName}. Dibuat dengan sepenuh hati.</span><button onClick={() => { setPreview(applied); setSelector(true); }}>Tema aktif: {themes.find((item) => item.id === applied)?.name} ↗</button></div></footer>
    <a className="telegram-float" href={"https://t.me/" + bot} target="_blank" rel="noreferrer">➤ &nbsp; Chat Telegram</a>
    {notice && <div className="notice" role="status">{notice} &nbsp; ✓</div>}
    {selectedProduct && <div className="theme-overlay" onMouseDown={(event) => { if (event.currentTarget === event.target) setSelectedProduct(null); }}><section className="theme-panel product-panel" role="dialog" aria-modal="true" aria-labelledby="product-title"><header><div><span className="eyebrow">{selectedProduct.kind.toUpperCase()} · {selectedProduct.badge.toUpperCase()}</span><h2 id="product-title">{selectedProduct.name}</h2><p>★ 4.9 · Pilihan pelanggan</p></div><button className="close" onClick={() => setSelectedProduct(null)} aria-label="Tutup detail produk">×</button></header><div className="detail-image"><Image src={imageUrl(selectedProduct.image)} alt={selectedProduct.name} width={900} height={900} /></div><p className="detail-description">{isSkin ? "Perawatan pilihan untuk menemani rutinitas harian Anda. Dibuat dengan perhatian pada bahan dan kenyamanan." : isBakery ? "Dibuat segar di dapur kami dengan bahan pilihan. Cocok dinikmati bersama atau sebagai hadiah manis." : isBoba ? "Diracik segar dengan bahan pilihan untuk menghadirkan rasa yang menyenangkan di setiap tegukan." : "Racikan pilihan yang dibuat segar setiap hari, dengan bahan berkualitas dan perhatian pada setiap detail."}</p><div className="panel-bottom"><b>{rupiah(selectedProduct.price)}</b><button className="primary" onClick={() => { add(selectedProduct); setSelectedProduct(null); }}>Tambah ke bag ↗</button></div></section></div>}
    {cartOpen && <div className="theme-overlay" onMouseDown={(event) => { if (event.currentTarget === event.target) setCartOpen(false); }}><section className="theme-panel cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title"><header><div><span className="eyebrow">PESANAN ANDA</span><h2 id="cart-title">Keranjang bag.</h2><p>{cartItems.length} item dipilih</p></div><button className="close" onClick={() => setCartOpen(false)} aria-label="Tutup">×</button></header><div className="cart-list">{cartItems.length ? cartItems.map((item, index) => <div className="cart-row" key={item.name + "-" + index}><span><b>{item.name}</b><small>{rupiah(item.price)}</small></span><button onClick={() => setCartItems((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Hapus</button></div>) : <p>Keranjang masih kosong. Temukan sesuatu yang Anda suka di menu kami.</p>}</div><div className="cart-total"><span>Total pesanan</span><b>{rupiah(cartTotal)}</b></div><div className="panel-bottom"><button className="under-button" onClick={() => setCartOpen(false)}>Lanjut belanja</button>{cartItems.length ? <a className="primary" href={"https://wa.me/" + whatsapp + "?text=" + orderText} target="_blank" rel="noreferrer">Pesan via WhatsApp ↗</a> : <button className="primary" onClick={() => setCartOpen(false)}>Jelajahi menu ↗</button>}</div></section></div>}
    {selector && <div className="theme-overlay" onMouseDown={(event) => { if (event.currentTarget === event.target) setSelector(false); }}><section className="theme-panel" role="dialog" aria-modal="true" aria-labelledby="theme-title"><header><div><span className="eyebrow">PERSONALISASI TOKO</span><h2 id="theme-title">Pilih suasana.</h2><p>Pratinjau tema, lalu terapkan ke seluruh halaman.</p></div><button className="close" onClick={() => setSelector(false)} aria-label="Tutup">×</button></header><div className="theme-list">{themes.map((item) => <button className={"theme-option " + (preview === item.id ? "selected" : "")} key={item.id} onClick={() => setPreview(item.id)}><span className="swatch" style={{ background: "linear-gradient(" + item.color + " 0 52%, " + item.paper + " 52%)" }}><i style={{ background: item.accent }} /></span><span className="theme-copy"><b>{item.name}</b><small>{item.note}</small></span><i className="radio">{preview === item.id ? "✓" : ""}</i></button>)}</div><div className="panel-bottom"><span>Pratinjau: <b>{theme.name}</b></span><button className="primary" onClick={() => { localStorage.setItem("lapaklink-theme", preview); window.dispatchEvent(new Event("lapaklink-theme-change")); setSelector(false); flash(theme.name + " diterapkan"); }}>Terapkan tema ↗</button></div></section></div>}
  </div>;
}
