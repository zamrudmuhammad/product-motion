# Plan doc — Shuffle One (`shuffle-one`)

> ⚠️ **Dokumen retroaktif.** Shuffle One dibuat SEBELUM konvensi plan doc ada
> (plan doc pertama di repo ini adalah `arc-carousel-template.md`). Dokumen ini
> ditulis ulang secara jujur dari kode yang ada — bukan rekaman keputusan
> historis. Sesuaikan kalau ada keputusan desain yang baru.

## Identitas & konsep
Template E-Commerce referensi: **cover-flow stack** — kartu produk aktif di
tengah, kartu tetangga menyamping kiri/kanan dengan rotasi + penyusutan +
perubahan opacity sebagai kedalaman. Kategori: `ecommerce`. Durasi 6s.
Aspect ratios: **9:16, 16:9, 1:1, 4:5** (tanpa 21:9 — satu-satunya template
yang tidak mendukung kelima ratio).

## Yang di-reuse dari engine (tidak ditulis ulang)
- **`TemplateCardChrome`** — scaffold bersama semua template kartu (root pointer
  handlers, cursor injection, zona header/footer + `zoneScale`). Shuffle One
  hanya mengisi body zona `product_card` (tumpukan kartu) sebagai `children`.
- **`ProductCardShell`** preset `full_image` + slots standar (`title` header,
  `logo` footer, `product_info`/`clipart_badge`/`cta` di `product_card`) —
  arsitektur kartu seragam, drag/resize/select copy items jalan penuh.
- **Timeline produk**: `productSlotAt()` + `easeInOutCubic` → `smoothProgress`
  (`(index + stepOffset) % total`). Tidak bikin timer sendiri.
- **Data**: `SAMPLE_PRODUCTS` (3 produk default).
- **Default layout lain**: `clipartBadge: "none"`, `customTitleText "Headline"`,
  `customBrandText "COMPLEX"`, `ctaText "Shop Now"`, `brandMarkMode "text"`.

## Yang khusus ditulis (identitas visual)
1. **Depth-stack math** — semua kartu dirender, posisi per `diff = index −
   smoothProgress` (`diff` di-wrap modulo `total` agar wrap last→first mulus;
   satuan: `xPercent` = % dari lebar kartu, `rotate` = derajat) — bukan cull;
   kartu jauh di-fade keluar:
   - Kartu tetangga (`|diff| ≤ 1`): `xPercent = ±44·r`, `rotate = ∓6°·r`,
     `scale = 1 − 0.12·r`, `opacity = 1 − 0.28·r`, `zIndex = 30 − (14..18)·r`
   - Kartu jauh (`|diff| > 1`): `xPercent = ±(44+30·r2)`, `rotate = ∓(6+4°)·r2`,
     `scale = max(0.7, 0.88 − 0.15·r2)`, `opacity = max(0, 0.72·(1 − 1.5·r2))`,
     `zIndex = 5`
   - Kartu tengah: `|diff| < 0.25` → `data-canvas-center` (wajib drag engine) +
     drag hanya aktif di kartu tengah; shadow tengah lebih dalam.
2. **Wadah stack**: `h-[360px] w-full max-w-[270px]`; tiap kartu `w-[82%]`
   absolute center, `rounded-2xl will-change-transform`.
3. Shadow sebagai kedalaman tambahan: tengah `0 20px 45px rgba(0,0,0,0.65)`,
   samping `0 10px 25px rgba(0,0,0,0.4)`.

## Pengecualian gotcha #3 (YANG DISENGANGA — keputusan user)
**Kartu samping Shuffle One memang MENYUSUT** (`scale = 1 − 0.12·r`, kartu
jauh sampai `0.7`). Ini keputusan user saat pembuatan Shuffle One — mekanisme
kedalaman cover-flow-nya justru scale, opacity, DAN shadow sekaligus. Gotcha
#3 ("semua kartu sama besar, kedalaman dari opacity/z-index") ditulis
 Kemudian dari iterasi Arc Carousel dan eksplisit menyebut pengecualian ini:
penyusutan kartu samping adalah keputusan user yang disengaja, bukan default.
Template baru TIDAK boleh meniru ini tanpa konfirmasi user.

## Gotcha yang berlaku
- **#1 (no scale sizing)**: `scale()` di sini murni untuk KEDALAMAN antar
  posisi stack — ukuran dasar kartu tidak pernah lewat scale (lebar box nyata
  `w-[82%]`). Font kartu tengah = ukuran natural.
- **#9/#10/#11 (per-card hit-testing, single resolver, context hook)**:
  tumpukan kartu tertransformasi — semua query engine harus lewat
  `resolveCard`/`cardIndexOf`, bukan `querySelector` global.

## YAGNI / keputusan yang tidak diambil
- Tidak ada culling (semua produk dirender, fade out cukup).
- Tidak ada konfigurasi UI untuk konstanta stack (semua hardcode + tabel ini).
- Tidak ada plan doc historis — dokumen ini rekonstruksi (lihat catatan atas).
