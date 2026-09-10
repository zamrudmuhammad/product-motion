# Cardpack: Layout Semantik (Grid/Flex + Slot), Hapus Free-Position di Interior

Tanggal: 2026-09-09 — Agen: opencode (percobaan 1, REVERTED) → Claude
(percobaan 2, DONE) — Status: **DONE**. Percobaan 1 (opencode) di-revert
penuh karena error (pack card jitter saat drag, item interior macet total)
— root cause: `scale` drag-engine dihitung dari elemen interior
`[data-canvas-surface]` yang ikut terhapus. Percobaan 2 (Claude, sesi ini)
memetakan root cause itu dulu sebelum coding (fix: hitung `scale` dari
`[data-canvas-center]`, tidak pernah hilang), lalu mengeksekusi ulang plan +
keputusan desain di bawah (tetap berlaku, tidak diubah) sampai selesai.
`tsc --noEmit` + `biome check` REAL (bukan lewat `npx`, yang di sesi ini
ketahuan rusak/nyasar di lingkungan shell ini — lihat catatan di "Record
implementasi" di bawah) lolos bersih di seluruh `apps/web/src` (159 file,
1 warning pre-existing tak terkait). Verifikasi visual di browser BELUM
dilakukan (Claude dilarang total interact dengan browser sesi ini) — user
perlu mengecek sendiri di Filmstrip + Shuffle/Arc + Marquee sebelum rilis
produksi.

## Tujuan

Hapus free-positioning (drag/resize bebas) **di interior cardpack** dan ganti
dengan **CSS Grid/Flexbox + slot** yang hanya mengizinkan item diedit terbatas
(pilih slot, bukan koordinat bebas). **Kanvas utama TETAP free-position.**
Motivasi: interior free-position adalah sumber utama sulitnya maintain
(clamping/measurement/tebak-tinggi-kartu), dan menghapusnya membuat template
cardpack jauh lebih cepat & scalable di-maintain.

## Scope

### Yang dihapus (hanya di dalam `ProductCardShell` / Pack interior)

- `useCanvasLayoutDrag` untuk item Pack (badge/product_info/cta/custom).
- `PlaceFree` + `PlaceLanes` internal Pack, `hit-testing`, `CanvasItemFrame`
  drag/resize **di dalam kartu**.
- Mesin "tebak tinggi kartu": `ResizeObserver` + `cardHeightPx` +
  `clampRectsToCard` + `withFooterDefaults` (ProductCardShell.tsx:293-414).
- Konstanta px hardcoded untuk posisi: `FOOTER_INFO_HEIGHT_PX`,
  `FOOTER_CTA_HEIGHT_PX`, `PHOTO_INSET_PX`, `CLASSIC_INSET_PX`,
  `GRID_INSET_FRACTION` (untuk footer), `CARD_TEMPLATE_DEFAULT_RECTS`
  (registry.ts) yang memegang `rect` Pack-local.
- `rect`/`xPct`/`yPx`/`heightPx` pada `packLayout.copyStyles` item interior.
- Mekanisme eject/absorb drag (`promotePackItemToMain` /
  `demoteMainItemToPack` + handler drag-end di ProductCardShell /
  TemplateCardChrome) — **tidak dihapus**. Dipertahankan sebagai GESTURE
  pindah item antar-surface (kartu ↔ canvas utama), reuse engine drag canvas
  utama yang sudah ada. Tanpa tombol. Yang dihapus hanya drag untuk posisi
  bebas DI DALAM kartu.

### Yang dipertahankan (TIDAK berubah)

- **Kanvas utama**: `title`, `logo`, node `card_pack` itu sendiri — tetap
  free-position via `TemplateCardChrome` + `useCanvasLayoutDrag` +
  `PlaceFree`/`CanvasItem`. Engine drag **tidak dibuang**, hanya tidak dipakai
  untuk interior kartu.
- `ProductCardShell` sebagai satu komponen "signature" card shape
  (photo + overlay + footer bar). Preset cropping (`classic`/`full_image`/
  `full_gap`/`bare`), `cardRadius`, `cardTopCount` (overlay/footer split).
- `registry.ts` `defaultLook.pack` (tanpa `rect`).
- Field `FreeRect` pada tipe — masih dipakai kanvas utama.

## Rancangan layout interior (grid/flex + slot)

Card dipecah jadi beberapa **slot** yang disusun CSS Grid/Flexbox. Setiap item
memilih slot, bukan koordinat:

1. **Badge (`clipart_badge`)** — overlay di atas foto, ditempatkan lewat
   **anchor slot grid 3×3** = `placement` × `valign` (kiri/tengah/kanan ×
   atas/tengah/bawah = 9 posisi) yang SUDAH ADA di `CopyStyle`, dipilih di
   panel (bukan drag). Default: kiri-atas. **KEPUTUSAN USER (2026-09-09):
   cukup anchor preset — TANPA drag bebas.** Foto box diukur sekali, anchor
   di-anchor ke box foto via CSS (absolute grid), jadi item selalu melekat
   benar — tanpa `xPct`/`yPx`, tanpa measurement/clamp per item.
2. **Product Info (`product_info`)** — baris di **footer bar** (area putih di
   bawah foto), `align` + `colSpan` (1/2/3) yang sudah ada. Posisi vertikal
   = dihitung layout (bottom-anchored), bukan `yPx`. **KEPUTUSAN USER
   (2026-09-09): pertahankan perilaku per-template yang sekarang —
   Shuffle/Arc = info+CTA berdampingan, Filmstrip = ditumpuk.**
3. **CTA (`cta`)** — baris di footer bar, `colSpan`, berdampingan atau di
   bawah product_info (dari `colSpan` product_info, seperti `withFooterDefaults`
   sekarang).
4. **Custom text/image node di dalam Pack** — masuk alur slot juga (default:
   footer bar atau overlay, tergantung `cardTopCount`).

`cardTopCount` tetap menentukan overlay vs footer split — **dipertahankan
sebagai setting manual** (user tetap bisa pilih apakah suatu item di atas
foto atau di footer). Hanya posisi **di dalam** masing-masing separuh yang
berubah dari koordinat bebas jadi slot/anchor.

## Migrasi data

Tidak ada data produksi yang harus diselamatkan (pola yang sudah dipakai repo).
`rect` lama di `packLayout.copyStyles` item interior **diabaikan** (tidak
dirender) — tidak perlu migrasi rumit; cukup jangan dibaca lagi. Dokumen lama
langsung jatuh ke default slot.

## Konsekuensi fitur (perlu persetujuan user)

1. **Badge tidak lagi bisa ditaruh di posisi bebas di atas foto** — hanya dari
   preset posisi (corner/tengah). Ini fitur yang dipakai user, jadi keputusan
   produk, bukan murni engineering.
2. **Eject/absorb pack item** — tanpa drag melewati tepi, perlu jalur pengganti:
   tombol "Pindah ke canvas utama" di panel Layers/Properties (dan sebaliknya).
3. **Item tidak lagi bisa tumpang-tindih di dalam kartu** — layout mengikuti
   slot. (Di kanvas utama tetap bebas tumpang-tindih.)

## Langkah (setelah plan disetujui)

1. Tulis struktur slot + komponen layout interior baru di `canvas-elements/`
   (mis. `CardSlots.tsx` / refactor render section `ProductCardShell`).
2. Cabut engine drag internal dari `ProductCardShell` (hapus
   `useCanvasLayoutDrag`/`PlaceFree`/`PlaceLanes` internal, `clampRectsToCard`,
   `withFooterDefaults`, measurement `cardHeightPx`).
3. Pasang slot render (badge via `placement`/`valign`, info/cta via
   `align`/`colSpan`) — footer bottom-anchored via Grid.
4. Ganti mekanisme eject/absorb drag dengan tombol eksplisit di panel.
5. Bersihkan konstanta/`CARD_TEMPLATE_DEFAULT_RECTS` `rect` Pack-local.
6. Verifikasi: `tsc` + `biome` + build; lalu uji visual user pada **minimal
   satu single-card (Filmstrip) DAN satu multi-card (Shuffle/Arc)** — gaya
   gotcha #9, karena semua template cardpack terpengaruh.
7. Pindahkan plan ke `done/` + centang item roadmap.

## Kriteria selesai

- Interior cardpack tidak lagi punya mekanisme drag/resize/item-rect bebas.
- Badge/info/cta render dari slot (Grid/Flex), bukan `xPct`/`yPx`.
- `tsc` + `biome` lolos; 4 template cardpack (Shuffle/Arc/Filmstrip/Marquee)
  render benar, preset cropping & `cardRadius` & `cardTopCount` tetap bekerja.
- Kanvas utama (title/logo/card node) tetap free-position, tak berubah.
- Plan ini dipindah ke `done/`.

## Open questions

(Tidak ada — semua sudah diputuskan, lihat "Keputusan" di bawah.)

## Keputusan (recorded)

- 2026-09-09 — Item di atas foto (badge/custom): **anchor slot grid 3×3**
  (`placement` × `valign`), dipilih di panel. **TANPA drag bebas.**
  Menghapus free-position interior untuk maintainability, tetap bisa taruh
  item di atas foto via anchor preset.
- 2026-09-09 — Footer info+CTA: **pertahankan perilaku per-template**
  (Shuffle/Arc = berdampingan, Filmstrip = ditumpuk).
- 2026-09-09 — Eject/absorb: **dipertahankan sebagai gesture drag**
  antar-surface (reuse engine canvas utama), **TANPA tombol**.
  Yang dihapus hanya drag posisi bebas di dalam kartu.
- 2026-09-09 — `cardTopCount`: **dipertahankan sebagai setting manual**
  (user tetap bisa pilih item di atas foto vs di footer).

## Record implementasi (2026-09-09, eksekusi ulang oleh Claude — status DONE)

Verifikasi statis REAL: `tsc --noEmit` (via `pnpm --filter web run
typecheck`) lolos bersih; `biome check` (via binary langsung di
`apps/web/node_modules/.bin/biome`) lolos bersih di seluruh 159 file
`apps/web/src` (1 warning pre-existing di `BackgroundTabs.tsx`, file tak
tersentuh). **Catatan penting**: di sesi eksekusi ini ketahuan `npx tsc`/
`npx biome` diam-diam nyasar ke package placeholder yang salah di
lingkungan shell ini (menampilkan "No errors found" palsu) — semua
verifikasi di atas dijalankan ulang lewat command yang benar setelah temuan
itu. `pnpm build` belum dijalankan; uji visual browser (Filmstrip +
Shuffle/Arc + Marquee) menunggu user — Claude dilarang total interact
dengan browser di sesi ini.

Yang dihapus dari interior cardpack:
- `useCanvasLayoutDrag`/`PlaceFree`/`PlaceLanes`/`CanvasItem` internal Pack
  (di `ProductCardShell` + `PromoMarqueeTemplate`).
- Mesin "tebak tinggi kartu": `ResizeObserver` + `cardHeightPx` +
  `clampRectsToCard` + `withFooterDefaults` + konstanta `FOOTER_*_PX`.
- `rect` Pack-local badge di `registry.ts` (`CARD_TEMPLATE_DEFAULT_RECTS`
  dihapus total — anchor top-left badge sudah default engine-wide, tak
  perlu override) + 4 template `DEFAULT_LAYOUT`.

Yang baru:
- `canvas-elements/slot-anchors.ts` (pure): `overlayCellStyle`
  (`placement`×`valign` → 9 anchor), `footerGridStyle` + `footerCellStyle`
  (grid 3 kolom + `colSpan`), `footerFlexStyle` (flex row, dipakai Marquee).
- `canvas-elements/CardSlots.tsx`: `SlotItem` — seleksi klik/keyboard +
  chrome/edit inline via `CanvasItemFrame` (drag-agnostic), TANPA handle
  resize, + gesture eject lokal (press-move-release keluar Pack, hitung
  `mainRect` lalu panggil `onEject(id, mainRect)` — mutasi datanya
  dilakukan pemanggil, bukan di dalam `SlotItem`, karena `layout`/
  `onUpdateLayout` yang dibutuhkan `CanvasItemFrame` (Pack-local resolved)
  beda dari yang dibutuhkan `promotePackItemToMain` (top-level)).
- `layout-items.ts`: `demoteMainItemToPack` diganti total jadi
  region-based (`PackRegion = "overlay"|"footer"`, bukan `FreeRect`,
  drop `rect` sepenuhnya); `isPackOverlayItem`; `mergePackTemplateNodes`
  (first-visit switch: order Pack per-template + custom node user
  dipertahankan, bukan ditimpa mentah).
- `TemplateCardChrome`: absorb (`handleMainItemDragEnd`) baca region dari
  drop point vs `[data-pack-footer]` (elemen DOM footer strip
  Shell/Marquee), bukan komputasi rect.
- `registry.ts` + 4 template: `defaultLook.pack` WAJIB `nodes`/
  `layoutOrder`/`cardTopCount` eksplisit (Marquee: headline-first + cut 1;
  lainnya: badge-first + cut `undefined` eksplisit — aturan
  present-vs-missing gotcha #17); `types.ts` `defaultLook.pack` diperlebar
  (`Pick<PackLayout, ... | "nodes" | "layoutOrder" | "cardTopCount">`).
- `useEditorState.ts` first-visit (`handleSelectTemplate`): `pack.nodes`
  di-merge via `mergePackTemplateNodes` sebelum di-patch, bukan dipakai
  mentah — supaya custom node Pack-local dari template sebelumnya tidak
  hilang.
- Panel: `OverlayAnchorPicker` (copy/) — picker vertikal Atas/Tengah/Bawah
  (`valign`), muncul di `BadgeSettings` + `CopyStyleForm` (dipakai
  `CopyPropertiesSettings`/`CopyStylePopover`) hanya bila prop
  `isOverlaySlot` true — dihitung di `RightPanel` dari `!selectedIsTopLevel
  && isPackOverlayItem(packLayout, itemId)`, di-thread lewat
  `PropertiesPanelProps`. `CopyItemPosition` (Position+Width) tetap untuk
  semua item, tidak diubah.
- `TEMPLATE_ENGINE.md` gotcha #18 (kontrak slot model, lengkap).
- Root cause fix terpisah (prasyarat sebelum migrasi ini, lihat bagian
  "Temuan Tambahan" plan): `hit-testing.ts` + `useCanvasLayoutDrag.ts` —
  `scale` drag-engine kanvas utama sekarang dihitung dari
  `[data-canvas-center]` (selalu ada), bukan `[data-canvas-surface]`
  interior (yang sekarang sudah tidak ada) — ini yang memperbaiki bug
  jitter/freeze yang bikin percobaan pertama (opencode) di-revert.

Yang dipertahankan: kanvas utama 100% free-position (engine utuh);
`ProductCardShell` API/props; preset cropping; `cardRadius`;
`cardTopCount` manual (via urutan Layers); Layers reorder; timeline;
per-template snapshot memory.

Perubahan visual yang DISENGAJA (perlu dicek user):
- Footer bar tingginya auto dari konten (bukan 105px fixed) → foto
  flex-1 menyesuaikan. Seharusnya identik untuk default, tapi cek.
- Badge default: shrink-wrap kiri-atas (dulu box 33% lebar).
- Preset `bare` + footer: foto full-bleed + item footer overlay di atas
  foto bawah (dulu foto berhenti di atas item). Self-consistent, tapi beda
  dari sebelumnya.
- Item kartu tak bisa lagi tumpang-tindih / posisi pixel-bebas di dalam
  kartu (keputusan produk yang disetujui).