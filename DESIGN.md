# DESIGN.md — BRI Wealth "Espresso Gold" Design System

> Instruksi untuk AI: Gunakan file ini sebagai sumber kebenaran (source of truth) saat membuat website, landing page, atau komponen UI. Jangan menambah warna di luar token. Jangan memakai gradien ungu/biru, emoji, atau sudut tajam. Semua warna dipanggil lewat CSS variable di bawah.

## 1. Karakter Visual
- Mood: premium, hangat, tenang, terpercaya (private banking / wealth management).
- Kesan material: kulit cokelat, kopi espresso, emas champagne, cahaya lembut (soft glow).
- Latar gelap cokelat yang memudar ke latte di bagian bawah; konten utama dibingkai garis emas.
- Ornamen: garis jaring/mesh tipis melengkung (opacity 4–8%), gelombang cahaya (light wave) halus, bola dunia titik-titik (dotted globe).
- Ikon: line/solid sederhana warna champagne di dalam lingkaran "orb" cokelat dengan glow tepi.

## 2. Warna (Design Tokens)
```css
:root {
  /* Latar */
  --espresso-900: #241710;  /* latar paling gelap, footer, overlay */
  --espresso-800: #362319;  /* latar utama bagian atas */
  --cocoa-700:    #4E372C;  /* latar tengah, surface */
  --cocoa-600:    #5E4436;  /* surface terangkat, hover */
  --mocha-500:    #7A5C49;  /* border halus, divider */
  --latte-300:    #BB9A80;  /* ujung bawah gradien latar */
  --latte-200:    #D9C3B0;  /* latar section terang (opsional) */

  /* Aksen emas */
  --gold-500:     #D4B158;  /* bingkai, garis aksen, tombol utama */
  --gold-400:     #DFBC73;  /* highlight bingkai, hover tombol */
  --champagne-300:#F8CDA4;  /* glow, ring cahaya */
  --copper-300:   #DDB591;  /* warna ikon / glyph */

  /* Teks */
  --text-primary:   #FFFFFF;  /* judul & teks di atas latar gelap */
  --text-secondary: #EADFD5;  /* paragraf */
  --text-muted:     #BFA999;  /* caption, disclaimer */
  --text-on-light:  #2E1D15;  /* teks di atas latar latte/terang */

  /* Gradien */
  --bg-page: linear-gradient(180deg, #362319 0%, #4E372C 45%, #8C6E5A 78%, #BB9A80 100%);
  --frame-gold: linear-gradient(135deg, #F1D48E 0%, #D4B158 40%, #A9873E 70%, #DFBC73 100%);
  --orb: radial-gradient(circle at 35% 30%, #6B4E3D 0%, #40291C 70%);
  --glow: 0 0 24px rgba(248,205,164,.45), 0 0 2px rgba(248,205,164,.9);
}
```
Proporsi pemakaian: 70% cokelat gelap (espresso/cocoa), 20% latte/mocha (transisi), 8% teks putih, 2% emas. Emas hanya untuk aksen, jangan untuk blok besar.

## 3. Tipografi
- Font: **Inter** (Google Fonts) untuk semua teks; fallback `"Helvetica Neue", Arial, sans-serif`.
- Display/H1: 56px / 1.1, weight 600, letter-spacing -0.01em, warna `--text-primary`.
- H2: 36px / 1.2, weight 600.
- H3: 24px / 1.3, weight 600.
- Body: 18px / 1.5, weight 400, warna `--text-secondary`, lebar maks 62ch.
- Tagline (mis. "Satu Bank Untuk Semua"): 28px, weight 700.
- URL / label kecil: 20px weight 500, `--text-secondary`.
- Disclaimer: 11–12px, weight 400, `--text-muted`.
- Mobile: H1 36px, H2 28px, body 16px.
- Rata kiri. Hindari teks rata tengah kecuali angka/statistik.

## 4. Layout & Spasi
- Grid 12 kolom, max-width 1200px, gutter 24px; padding samping 108px desktop (setara margin poster), 20px mobile.
- Skala spasi: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Struktur halaman: Header logo (kiri: Danantara, kanan: BRI / BRI Private / BRI Prioritas) → Hero (judul 2 baris + paragraf) → Showcase card berbingkai emas → Section produk → Footer (URL, tagline, kontak, disclaimer OJK/LPS/BI).
- Ruang kosong lega: jarak antar section 96–128px.

## 5. Komponen
**Showcase Card (bingkai emas)**
- Border 3px dengan `--frame-gold` (teknik: wrapper padding 3px + background gradien), radius 40px, isi radius 37px.
- Isi: gradien radial cokelat `#5A4031` di tengah → `#2E1D15` di tepi, ditambah gelombang cahaya.

**Icon Orb**
- Lingkaran 112px (mobile 72px), background `--orb`, border 1.5px `rgba(248,205,164,.55)`, box-shadow `--glow`.
- Ikon 48px warna `--copper-300`. Set ikon: rumah (KPR), mobil (KKB), kartu kredit, grafik investasi, perisai asuransi.
- Orb dapat dihubungkan oleh ring garis tipis bercahaya 2px `--champagne-300`.

**Tombol**
- Primary: background `--gold-500`, teks `--text-on-light`, radius 999px, padding 14px 28px, weight 600; hover `--gold-400` + `--glow`.
- Secondary: transparan, border 1.5px `--gold-500`, teks `--gold-400`; hover background `rgba(212,177,88,.12)`.

**Kartu produk**
- Background `rgba(78,55,44,.6)` + `backdrop-filter: blur(8px)`, border 1px `rgba(223,188,115,.25)`, radius 24px, padding 32px.

**Footer**
- Badge "BRI Contact Premium 24/7" dalam kotak outline putih radius 8px.
- Baris kontak: ikon WhatsApp + "Sabrina 0812 1214 017" | "www.bri.co.id".
- Disclaimer: "BRI is a verified member of LPS & licensed and supervised by Otoritas Jasa Keuangan & Bank Indonesia".

## 6. Efek & Motion
- Glow lembut, bukan neon. Shadow selalu bernuansa cokelat/champagne, bukan hitam murni.
- Animasi: fade-up 400ms ease-out; hover orb scale 1.04; ring cahaya berputar pelan (20s) opsional. Hormati `prefers-reduced-motion`.

## 7. Larangan (Don't)
- Jangan pakai biru BRI sebagai warna dominan di tema ini (logo cukup putih).
- Jangan pakai warna neon, hijau, ungu, atau abu-abu netral murni.
- Jangan pakai emoji sebagai ikon.
- Jangan pakai bayangan hitam keras atau sudut tajam (radius minimum 12px).
- Jangan menaruh teks putih di atas area latte terang tanpa memeriksa kontras.

## 8. Prompt Singkat untuk AI
"Buat website dengan gaya premium wealth banking: latar gradien cokelat espresso (#362319) ke latte (#BB9A80) dari atas ke bawah, aksen bingkai emas (#D4B158), glow champagne (#F8CDA4), ikon copper (#DDB591) di dalam orb cokelat bercahaya. Font Inter, judul putih weight 600, rata kiri, ruang kosong lega, radius besar (24–40px), ornamen garis mesh tipis dan gelombang cahaya. Ikuti token di DESIGN.md."
