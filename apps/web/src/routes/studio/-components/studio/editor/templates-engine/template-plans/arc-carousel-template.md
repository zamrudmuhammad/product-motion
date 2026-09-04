# Template Baru: Arc Carousel (kartu melengkung berjejer)

## Paham konsepnya?
Ya. Dari 2 referensi gambar:
- Kartu produk disusun **melengkung membentuk busur/setengah lingkaran** (fan/arc), bukan grid lurus.
- Tiap kartu **miring (rotate) mengikuti sudut posisinya** di busur — kartu di tengah tegak, makin ke pinggir makin miring.
- Kartu **aktif ada di tengah/depan** (paling besar, paling jelas), kartu di sisi kiri-kanan mengecil/opacity turun mengikuti jarak dari tengah (mirip pola fanned-stack di `ShuffleOneTemplate`, tapi posisinya di busur, bukan di depan-belakang lurus).
- Animasi: array kartu **bergeser melingkar (rotate position)** sepanjang busur setiap kali produk aktif berganti — jadi seperti roda/carousel yang berputar, bukan crossfade datar.

## Saran nama
| Nama | Kenapa cocok |
|---|---|
| **Arc Carousel** (rekomendasi) | Deskriptif, jelas ke tim & user: kartu di busur, carousel berputar |
| Fan Rotator | Menekankan gerak rotasi kipas |
| Halo Cards | Lebih brand-able, kesan premium/melingkar cahaya |
| Rainbow Fan | Casual, cocok kalau target sosial/lifestyle |

Saya pakai **`arc-carousel`** sebagai id kerja di plan ini — ganti kalau kamu mau nama lain.

## Yang di-reuse dari engine (tidak ditulis ulang)
- **Zone system** (`header` / `product_card` / `footer`) dari `types.ts` + `layout-items.ts` — header judul & footer CTA tetap pakai zone biasa, drag/resize via `useCanvasLayoutDrag()` sama seperti template lain.
- **Timeline produk**: `product-timing.ts` → `productSlotAt()` untuk tahu index produk aktif + progress transisi tiap frame. Tidak bikin timer sendiri.
- **Copy styling** per item: `copy-style.ts` (dipakai kalau ada teks per-kartu).
- **Elemen siap pakai** di `canvas-elements/` kalau butuh logo/CTA/badge di header-footer.

## Yang HARUS ditulis khusus (identitas visual template ini)
- **Matematika busur (arc math)**: hitung posisi (x, y), rotate, scale, opacity, z-index tiap kartu berdasarkan `diff = index - activeIndex` — pola ini serupa filosofi `ShuffleOneTemplate` (pakai `diff` untuk transform), tapi rumus geometrinya beda (trig sin/cos sepanjang busur, bukan translate-X depth-stack).
- Transisi **rotasi busur** saat produk aktif berpindah (interpolasi sudut, bukan interpolasi opacity/scale linear biasa).

Ini satu-satunya bagian baru — sisanya reuse penuh.

## YAGNI — sengaja TIDAK dibangun dulu
- ❌ Radius/sudut busur bisa diatur user via UI slider — hardcode konstanta dulu (radius, sudut sebar, max kartu terlihat), sama seperti template lain yang hardcode geometrinya (`ShuffleOneTemplate` juga begitu).
- ❌ Freeform drag-position kartu individual di busur — busur dihitung otomatis dari index, bukan draggable per-card.
- ❌ Animasi/motion per elemen teks (headline/logo/footer) — sudah disepakati sebelumnya: belum digarap sampai diminta eksplisit.
- ❌ Direction toggle (busur ke atas vs ke bawah) — cukup satu arah dulu, bisa expand kalau memang dipakai.
- ❌ Sub-varian (mis. busur penuh 360° / setengah) — mulai dari satu bentuk `arc-carousel` valid, bukan sistem konfigurasi.

## Struktur folder — post-migrasi, ikut `TEMPLATE_ENGINE.md`
Engine sudah dimigrasi ke folder nested per-concern (`timeline/`, `styling/`, `layout/`, `data/`,
`catalog/<category>/`). Arc Carousel masuk kategori baru **`cards`** (lihat keputusan di bawah):

```
catalog/
  cards/
    ArcCarouselTemplate.tsx   # single file dulu, ikut aturan di TEMPLATE_ENGINE.md
```

Kalau nanti arc-math logic-nya jadi besar (>~300 baris), baru dipecah ke sub-folder
`catalog/cards/arc-carousel/` (index.tsx + helper) — sesuai scaling trigger di
`TEMPLATE_ENGINE.md`, bukan dilakukan preemptive sekarang.

## Touchpoint registrasi
3 file disentuh saat implementasi (2 seperti biasa + 1 karena kategori baru):
1. `types.ts` — ✅ sudah ditambah `"cards"` ke union `TemplateCategory`.
2. `catalog/cards/ArcCarouselTemplate.tsx` — komponen baru.
3. `registry.ts` — tambah 1 entry:
```ts
"arc-carousel": {
  id: "arc-carousel",
  name: "Arc Carousel",
  category: "cards",
  durationSec: 6,
  description: "Cards arranged in a curved arc, rotating carousel transition",
  aspectRatios: ["9:16", "1:1", "4:5", "16:9", "21:9"],
  tags: ["arc", "carousel", "cards"],
  Component: lazy(() => import("./catalog/cards/ArcCarouselTemplate")),
},
```

## Keputusan final (dikonfirmasi user)
- **Kategori**: `cards` — kategori baru, payung untuk semua template bergaya-kartu ke depan
  (bukan cuma Arc Carousel), konsisten dengan `minimal` yang juga kategori bergaya bukan vertikal bisnis.
- **Jumlah kartu terlihat, tergantung aspect ratio** (bukan angka tetap — arc math harus baca
  `aspectRatio` dari `TemplateProps`):
  - Portrait (`9:16`, `4:5`): **3 kartu terlihat**, sudut sebar sempit.
  - Landscape (`16:9`, `21:9`, `1:1` dianggap mendekati landscape/square-wide): **5 kartu terlihat**,
    sudut sebar lebih lebar, kartu paling pinggir **terpotong tipis** di edge canvas (bukan
    fade-out penuh — sengaja overflow sedikit di luar viewport biar kerasa "melengkung terus").
- **Mood warna default**: putih bersih (background solid/light), sesuai referensi gambar 1.
