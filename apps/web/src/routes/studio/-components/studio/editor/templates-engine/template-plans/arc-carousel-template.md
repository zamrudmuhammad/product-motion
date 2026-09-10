# Template Baru: Arc Carousel (kartu melengkung berjejer)

## Paham konsepnya?
Ya. Dari 2 referensi gambar:
- Kartu produk disusun **melengkung membentuk busur/setengah lingkaran** (fan/arc), bukan grid lurus.
- Tiap kartu **miring (rotate) mengikuti sudut posisinya** di busur — kartu di tengah tegak, makin ke pinggir makin miring.
- **Semua kartu ukurannya SAMA PERSIS** (keputusan final user). Kedalaman hanya lewat opacity/brightness/z-index, bukan perbedaan ukuran.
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
- **`TemplateCardChrome`** — scaffold bersama semua template kartu (root
  pointer handlers, cursor injection, zona header/footer + `zoneScale`).
  Diekstrak setelah template ke-3; Arc hanya mengisi body zona
  `product_card` (busur kartu) sebagai `children`.
- **Zone system** (`header` / `product_card` / `footer`) dari `types.ts` + `layout-items.ts` — header judul & footer CTA tetap pakai zone biasa, drag/resize via `useCanvasLayoutDrag()` sama seperti template lain.
- **Timeline produk**: `product-timing.ts` → `productSlotAt()` untuk tahu index produk aktif + progress transisi tiap frame. Tidak bikin timer sendiri.
- **Copy styling** per item: `copy-style.ts` (dipakai kalau ada teks per-kartu).
- **Elemen siap pakai** di `canvas-elements/` kalau butuh logo/CTA/badge di header-footer.

## Yang HARUS ditulis khusus (identitas visual template ini)
- **Matematika busur (arc math)**: hitung posisi (x, y), rotate, opacity, z-index tiap kartu berdasarkan `diff = index - activeIndex` — pola ini serupa filosofi `ShuffleOneCardPack` (pakai `diff` untuk transform), tapi rumus geometrinya beda (trig sin/cos sepanjang busur, bukan translate-X depth-stack).
- Transisi **rotasi busur** saat produk aktif berpindah (interpolasi sudut, bukan interpolasi opacity/scale linear biasa).

Ini satu-satunya bagian baru — sisanya reuse penuh.

## ⚠️ Gotcha penting (sudah dibayar mahal lewat iterasi user)
- **JANGAN perbesar kartu lewat `transform: scale(cardScale)`** — teks ikut ter-scale sehingga font tampak lebih besar dari template lain (mis. `ShuffleOneCardPack`). Besarkan lebar aslinya: `width: BASE_CARD_WIDTH * cardScale`, biarkan teks dirender natural. Ini keputusan final dari komplain user "font arc lebih besar dari shuffle one".
- **JANGAN mengecilkan kartu sisi** (`scaleDecay = 0`) — user minta semua kartu sama besar. Kedalaman cukup dari opacity/brightness/z-index.
- **JANGAN sembunyikan copy items di default layout** — user minta arsitektur kartu (`ProductCardShell` + produk info/CTA) tetap sama seperti template lain. Default layout pakai slots standar (`title` header, `logo` footer, `product_info`/`clipart_badge`/`cta` product_card), `cardPreset: "full_image"`.
- **Model visual final = 2D photo fan** (translate + rotate di busur). Bukan 3D cylinder (`rotateY/translateZ/perspective`) — user menolak 3D karena terlihat "dipaksakan". Jangan balik ke 3D tanpa konfirmasi.
- Di **9:16** kartu sisi otomatis terpotong tepi layar kalau kartu dibuat besar & sama rata — konsekuensi lebar kanvas 405px, bukan bug. Jangan "perbaiki" dengan mengecilkan kartu tanpa bilang ke user.

## YAGNI — sengaja TIDAK dibangun dulu
- ❌ Radius/sudut busur bisa diatur user via UI slider — hardcode konstanta dulu (radius, sudut sebar, max kartu terlihat), sama seperti template lain yang hardcode geometrinya (`ShuffleOneCardPack` juga begitu).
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
    ArcCarouselCardPack.tsx   # single file dulu, ikut aturan di TEMPLATE_ENGINE.md
```

Kalau nanti arc-math logic-nya jadi besar (>~300 baris), baru dipecah ke sub-folder
`catalog/cards/arc-carousel/` (index.tsx + helper) — sesuai scaling trigger di
`TEMPLATE_ENGINE.md`, bukan dilakukan preemptive sekarang.

## Touchpoint registrasi
3 file disentuh saat implementasi (2 seperti biasa + 1 karena kategori baru):
1. `types.ts` — ✅ sudah ditambah `"cards"` ke union `TemplateCategory`.
2. `catalog/cards/ArcCarouselCardPack.tsx` — komponen baru.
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
  Component: lazy(() => import("./catalog/cards/ArcCarouselCardPack")),
},
```

## Keputusan final (dikonfirmasi user)
- **Kategori**: `cards` — kategori baru, payung untuk semua template bergaya-kartu ke depan
  (bukan cuma Arc Carousel), konsisten dengan `minimal` yang juga kategori bergaya bukan vertikal bisnis.
- **Jumlah kartu terlihat, tergantung aspect ratio** (`maxDiff`):
  - Portrait/square (`9:16`, `4:5`, `1:1`): **3 kartu terlihat** (`maxDiff: 1`).
  - Landscape (`16:9`, `21:9`): **5 kartu terlihat** (`maxDiff: 2`), kartu paling pinggir
    terpotong tipis di edge canvas (sengaja overflow sedikit biar terasa "melengkung terus").
- **Semua kartu sama besar** — tidak ada pengecilan kartu sisi.
- **Mood warna default**: putih bersih (background solid/light), sesuai referensi gambar 1
  (di studio tetap mengikuti setting background user, default hitam).

## Implementasi final (arc-math terkini — sumber kebenaran ada di `ArcCarouselCardPack.tsx`)
Transform tiap kartu: `translate(-50%, -50%) translate(xPx, yPx) rotate(θ) scale(distanceScale)`
dengan:
- `θ = diff * spreadRad`
- `xPx = sin(θ) * radiusPx`
- `yPx = radiusPx * (1 - cos(θ)) * yDropFactor`
- lebar kartu asli = `BASE_CARD_WIDTH (180) * cardScale` — **bukan** transform scale.
- `scaleDecay = 0` (semua kartu sama besar); `opacityDecay`/`brightnessDecay` kecil untuk depth.
- Kartu dengan `distance > maxDiff + 0.6` di-cull.

Konstanta per ratio (state saat dokumen ini ditulis — kalau diubah di kode, sinkronkan di sini):

| Ratio | `spreadDeg` | `radiusPx` | `maxDiff` | `cardScale` | `opacityDecay` | `brightnessDecay` |
|---|---|---|---|---|---|---|
| 9:16 | 30 | 550 | 1 | 1.2 | 0.10 | 0.04 |
| 4:5 | 28 | 610 | 1 | 1.25 | 0.08 | 0.03 |
| 1:1 | 26 | 640 | 1 | 1.25 | 0.08 | 0.03 |
| 16:9 | 14 | 1000 | 2 | 1.0 | 0.12 | 0.04 |
| 21:9 | 14 | 1100 | 2 | 1.05 | 0.08 | 0.03 |

(Catatan implementasi: 16:9 jatuh ke cabang `default` di `arcGeometryFor`.)
`yDropFactor = 1` untuk semua ratio.

Catatan: nilai-nilai ini sudah dituning bersama user lewat beberapa iterasi (overlap, ukuran,
font). Jangan ubah tanpa konfirmasi visual ke user.
