# Layers → Properties Panel (Tombol "Layer" di mode Product Clip Only)

**Status:** DISETUJUI USER 2026-09-06 (revisi 3, hasil audit) — eksekusi berjalan.
**Tanggal:** 2026-09-06

## Tujuan

Di mode **productClipOnly** (tampilan clip produk penuh — "versi
TimelineProductTrack"), area zona yang tersembunyi digantikan tombol
chip **"Layer"**. Klik → right panel membuka tab **Properties** +
accordion **Layers**: grup zona **Header / Card / Footer** + item,
full aksi, drag-reorder semirip mungkin dengan timeline.

**Timeline mode NORMAL tidak berubah sama sekali** — rows zona, item
clip bar, dan clip produk tetap utuh (keputusan user: clip bar jangan
sampai dihapus).

## Keputusan final (dari diskusi user)

1. Tombol "Layer" HANYA di mode productClipOnly; mode normal tak
   tersentuh.
2. Klik → Properties tab aktif + accordion Layers terbuka.
3. Layers Properties = grup zona bernama **Header / Card / Footer**.
4. Reorder di Properties: **drag** (pola pointer yang sama).
5. Semua file UI di `right-panel/properties/layers/` (konvensi
   subfolder per jenis: badge/, copy/, logo/, product-info/).
6. `TimelineZoneList.tsx` dan `useTimelinePanel.ts` **TETAP ADA dan
   TIDAK DIUBAH** (hasil audit — lihat §Audit).

## Audit desain (revisi 2 → 3)

- **Hook bersama `useLayerEditing` DIHAPUS dari plan.** Mengangkat
  state/handler dari `useTimelinePanel` menciptakan dependency
  lintas-fitur (timeline ↔ right-panel) + risiko regresi ke permukaan
  yang sudah jalan, padahal state yang benar-benar perlu dishare cuma
  SELEKSI — dan channel-nya sudah ada: `onHighlightCopy`
  (`editor.highlightedCopyId`, sudah diterima RightPanel & TimelinePanel).
  State UI lain (openCopyId, openExtra, drag) = lokal per surface.
- **Nesting ✓** — 3 tingkat, identik `properties/copy/`; 3 file flat.
- **Registry ✓** — Layers bukan `ConfigKind` (bukan editor satu item);
  section accordion statis, tidak masuk `registry.ts`. Export via
  `properties/index.ts`.
- **Redundansi tersisa** ~40 baris plumbing pointer di `useLayersPanel`
  — diterima sebagai biaya nol-regresi (timeline 100% untouched).

## Langkah

1. **`right-panel/properties/layers/`** (folder baru, 3 file):
   - `LayersSection.tsx` — accordion "Layers": grup zona Header/Card/
     Footer (turun dari `itemsInZone`, tidak ada hardcode item) +
     `LayerRow` per item.
   - `LayerRow.tsx` — drag handle, icon jenis, label, eye (hide),
     pencil (copy-edit — komponen editor copy YANG SAMA dgn row
     timeline, via import, bukan salinan), gear (fokus/aktifkan config
     jenis item), trash (jika extra), klik = select via
     `onHighlightCopy`.
   - `useLayersPanel.ts` — state lokal (openCopyId/openExtra, pointer
     reorder dgn pointer capture pada container list Properties) +
     konsumsi pure helpers dari barrel templates-engine
     (`removeLayoutNode`, `moveLayoutItem`, `itemsInZone`,
     `getItemZone`, `cardTopCountAfterMove`).
2. **PropertiesPanel** render section Layers (accordion di atas,
   sebelum config jenis aktif). Export via `properties/index.ts`.
3. **Koneksi tab**: lift `activeTab` RightPanel → StudioPage (props
   `activeTab`/`onActiveTabChange`) + state `layersOpen`
   (`layersOpen`/`onLayersOpenChange`). Tombol Layer timeline →
   `onLayersOpenChange(true)`; accordion Layers ditutup → `false`.
4. **TimelinePanel (productClipOnly saja)**: area kosong di bawah
   floating product track → tombol chip "Layer" (icon + label,
   `aria-expanded`). TimelineProductTrack, rect, mode normal, dan
   seluruh `useTimelinePanel` tidak disentuh.
5. **Verifikasi** (user + agen): tsc + biome; mode normal identik
   (rows, bar clip, copy-edit, drag antar zona); Properties Layers —
   select/hide/copy-edit/gear/trash; drag reorder antar zona dari
   Properties (cardTopCount semantics); tombol Layer buka Properties;
   productClipOnly; drag canvas tidak terganggu; export benar.

## Risiko / catatan

- Pointer capture & hit-test reorder di Properties wajib ke container
  list Properties (bukan frameRef timeline) — hook lokal terima
  containerRef sendiri.
- Jangan portal: row Properties harus keturunan DOM container yang
  di-hit-test.
- Highlight bar biru di timeline rows tetap milik seleksi timeline;
  sinkron dua arah dengan seleksi Properties = menyusul kalau perlu
  (YAGNI).
- Nol perubahan di templates-engine → folder map & gotcha tidak sentuh.

## Log eksekusi (2026-09-06)

- Langkah 1–4 selesai. Detail implementasi:
  - `resolveHighlightId` dipindah `layout-helpers.ts` (shared),
    `timeline-constants.ts` re-export — right-panel tidak import dari
    timeline.
  - `AccordionSection` dapat mode controlled (`open`/`onOpenChange`,
    backward-compatible).
  - `right-panel/properties/layers/`: `LayersSection.tsx`, `LayerRow.tsx`
    (reuse `LayoutRowEditor` + `kindIcon`), `useLayersPanel.ts` (pointer
    capture di container list sendiri, FLIP animation, helpers murni dari
    barrel).
  - RightPanel: tab di-lift ke StudioPage (`activeTab`/
    `onActiveTabChange`), props `layersOpen`/`onLayersOpenChange`,
    accordion "Layers" di atas accordion item aktif (tab Properties).
  - TimelinePanel: mode productClipOnly → rows zona dibungkus
    `invisible` (DOM tetap untuk pengukuran `productClipRect`) + tombol
    chip "Layer" (`onOpenLayers`) di bawah floating track.
  - `useTimelinePanel` & `TimelineZoneList`: NOL perubahan logika ✓.
- Revisi posisi (feedback user): tombol "Layer" dipindah dari overlay
  bawah ke toolbar TimelineHeader — di samping Add item / toggle
  product-clip / reset, hanya tampil saat mode productClipOnly.
- tsc + biome bersih. Verifikasi visual & export menunggu uji user.