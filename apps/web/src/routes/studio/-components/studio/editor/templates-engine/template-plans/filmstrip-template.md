# Template Baru: Filmstrip (kartu hero tunggal + foto slide)

## Paham konsepnya? (dari referensi gambar user)
Ya. Satu referensi gambar (9:16, background hitam):
- **Satu kartu hero besar** di tengah kanvas — arsitektur kartu standar engine:
  `ProductCardShell` preset `full_image` (foto mengisi area atas, bar putih di
  bawah berisi nama produk, harga, CTA).
- **Info bar rata TENGAH** (beda dari default kiri): Product Name bold, harga
  di bawahnya, lalu pill CTA di tengah — via `copyStyles` default layout
  (`product_headline.align: "center"`, `cta.align/placement: "center"`),
  tetap user-editable seperti copy item lain.
- **Rail thumbnail "next products"** vertikal di kiri-atas AREA FOTO: tumpukan
  thumbnail kecil rounded (≈44px), berisi produk lain selain yang aktif
  (urut mulai dari produk berikutnya, maks 5). Statis — tidak ikut animasi.
- **Animasi: foto produk bergeser horizontal** (standard slide). Hanya FOTO
  yang bergerak; frame kartu, info bar, rail thumbnail, header, footer tetap.
  Model visual: seperti filmstrip — jendela satu frame, strip foto bergeser
  di belakangnya. Arah: foto masuk dari kiri, keluar ke kanan.

## Saran nama
| Nama | Kenapa cocok |
|---|---|
| **Filmstrip** (rekomendasi) | Persis metaforanya: satu jendela frame, strip foto bergeser di belakangnya + rail thumbnail seperti bingkai film |
| Hero Slide | Menekankan kartu hero tunggal + transisi slide |
| Spotlight Deck | Kesan produk tunggal yang di-spotlight bergantian |
| Lookbook Rail | Menekankan rail thumbnail bergaya lookbook |

Id kerja di plan ini: **`filmstrip`** — ganti kalau mau nama lain.

## Yang di-reuse dari engine (tidak ditulis ulang)
- **`TemplateCardChrome`** — scaffold bersama semua template kartu (root
  pointer handlers, cursor injection, zona header/footer). Setelah template
  ke-3, duplikasi ±200 baris ini diekstrak; Filmstrip hanya mengisi body
  zona `product_card` sebagai `children` (`cardZoneClassName="py-1"`).
- **`ProductCardShell`** preset `full_image` — bentuk kartu (foto + bar putih)
  sama persis dengan template lain, drag/resize/select copy items tetap jalan.
- **Zone system** (`header` / `product_card` / `footer`) + `useCanvasLayoutDrag`
  + `PlaceLanes` / `PlaceColumns` / `CanvasItem` / `MediaZoneItem` — header
  judul & footer logo tetap zone biasa.
- **Timeline produk**: `productSlotAt()` + `easeInOutCubic` → `smoothProgress`
  (pola sama persis dengan Shuffle One / Arc Carousel). Tidak bikin timer.
- **Copy styling**: `copy-style.ts` untuk rata-tengah info bar & CTA.
- **Data**: `SAMPLE_PRODUCTS`.

## Yang HARUS ditulis khusus (identitas visual template ini)
1. **Filmstrip slide math**: strip foto `activeProducts + clone produk pertama`
   (untuk wrap last→first mulus), tiap slide `translateX((smoothProgress − i) × 100%)`.
   Hanya slide di jendela (|offset| ≤ ~100%) yang di-render (cull). Ini
   satu-satunya animasi baru — pola `smoothProgress` sama seperti template lain,
   hanya konsumennya beda (translate strip, bukan posisi kartu per-`diff`).
2. **Rail thumbnail next-products**: elemen tetap template (bukan copy item),
   dirender di atas foto dalam area foto. Hardcode (size, gap, max 5) — YAGNI.

## Satu-satunya sentuhan infra bersama
`ProductCardShell` ditambah **satu prop opsional** `renderPhoto?: (item) => ReactNode`
— mengganti isi foto (default: perilaku lama persis, template lain tak
terpengaruh). Ini dibutuhkan karena foto ber-sliding butuh render >1 foto di
dalam foto-well yang sudah clip/rounded oleh shell, tanpa membongkar
arsitektur kartu. Alternatif (bikin kartu sendiri dari nol di template)
ditolak karena melanggar aturan "kartu seragam lewat `ProductCardShell`".

## ⚠️ Gotcha (diwarisi TEMPLATE_ENGINE.md + keputusan template ini)
- Kartu **TIDAK** di-size dengan `transform: scale()` — lebar asli
  `BASE_CARD_WIDTH × cardScale` per ratio (pola Arc Carousel).
- Arsitektur kartu tetap `ProductCardShell` slots standar
  (`product_info` / `cta` di card footer, `clipart_badge` tersedia) — tidak
  ada copy item disembunyikan. Default `clipartBadge: "none"` sesuai referensi.
- Rail thumbnail adalah elemen identitas template (hardcode), BUKAN copy item
  draggable — sama filosofinya dengan arc-math Arc Carousel yang dihardcode.
- Foto slide = translate posisi, bukan scale/crossfade opacity.
- Info bar menampilkan produk **current** (`slot.index`, pindah di awal xfade)
  — konsisten dengan perilaku Shuffle One / Arc Carousel.

## YAGNI — sengaja TIDAK dibangun dulu
- ❌ Arah slide bisa diatur user (kiri→kanan vs kanan→kiri) — satu arah dulu.
- ❌ Rail thumbnail draggable/posisinya bisa diatur — hardcode kiri-atas.
- ❌ Jumlah thumbnail terlihat via UI knob — hardcode max 5.
- ❌ Kenetic/parallax/peek slide berikutnya di jendela — slide bersih 1 frame.
- ❌ Sub-varian (rail kanan, rail horizontal bawah) — satu komposisi valid.

## Struktur folder — ikut `TEMPLATE_ENGINE.md`
Kategori **`cards`** sudah ada (payung template bergaya-kartu, keputusan Arc
Carousel) — tidak ada kategori baru.

```
catalog/
  cards/
    FilmstripTemplate.tsx   # single file, <300 baris
```

## Touchpoint registrasi (3 file, tanpa kategori baru)
1. `canvas-elements/ProductCardShell.tsx` — tambah prop opsional `renderPhoto`.
2. `catalog/cards/FilmstripTemplate.tsx` — komponen baru.
3. `registry.ts` — tambah 1 entry:
```ts
"filmstrip": {
  id: "filmstrip",
  name: "Filmstrip",
  category: "cards",
  durationSec: 6,
  description: "Single hero card, product photos slide across the frame, next-up thumbnail rail",
  aspectRatios: ["9:16", "1:1", "4:5", "16:9", "21:9"],
  tags: ["slide", "hero", "cards"],
  Component: lazy(() => import("./catalog/cards/FilmstripTemplate")),
},
```

## Keputusan final (dari user)
- Foto produk yang bergerak (slide standard), kartu TIDAK bergerak.
- Rail next-products di kiri atas (di dalam area foto).
- Kategori `cards`, semua aspect ratio didukung.

## Konstanta per ratio (state awal — kalau diubah di kode, sinkronkan di sini)
Lebar kartu dihitung otomatis (tanpa `cardScale` lagi, setelah dua iterasi
review user):

```
width = min(canvasWidth − 2×8, (720 − 48 − 152) × 3/4)
        └─ hampir menyentuh sisi ─┘      └──── cap tinggi kanvas ────┘
```

| Ratio | Lebar kartu | Penentu |
|---|---|---|
| 9:16 | 389px | lebar kanvas (405 − 16) — **gap 8px tiap sisi**, sesuai keinginan user |
| 4:5 | 390px | cap tinggi |
| 1:1 | 390px | cap tinggi |
| 16:9 | 390px | cap tinggi — kartu center, sisi kosong memang komposisinya |
| 21:9 | 390px | cap tinggi |

Keputusan user: kartu harus **full width dengan gap sangat tipis di tepi
layar** (8px), bukan sekadar "ukuran sumber × scale". Untuk mencapainya,
overhead vertikal dipangkas: zona `product_card` di Filmstrip memakai
`py-1` (bukan py-2 seperti template lain). `CARD_OVERHEAD_HEIGHT_PX = 152`
= header zone (48+8) + footer zone (48+8) + product_card py-1 (8) +
2 flex gap (32).

Rail thumbnail: `THUMB_SIZE = 34px`, `gap 8px`, maks 5, posisi `top-3 left-3`
di dalam foto-well, ring tipis. Urutan: **mulai dari produk aktif** lalu
produk berikutnya (wrap-around). Thumb aktif (pertama) = opacity penuh +
`ring-2 ring-white/90`; thumb lain `opacity-60` — penanda mana foto yang
sedang aktif (feedback user review kedua).

Nilai-nilai ini belum dituning visual bersama user — wajar diubah lewat iterasi
review, tapi update tabel ini setiap kali konstanta di kode berubah.
