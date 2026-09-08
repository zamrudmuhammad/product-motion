# Zona bisa di-resize vertikal manual — status: DRAFT (belum mulai)

Ditulis: 2026-09-08, agen: Claude (sesi debugging Position/Width/Align +
"item keluar canvas").

## Konteks / kenapa ini muncul

Saat mendiskusikan bug "item keluar dari canvas" (badge `% OFF` yang
di-scale/font-size-nya kebesaran sampai visualnya menimpa zona header),
sempat dicoba dua fix — keduanya di-REVERT setelah user mengklarifikasi
maksud aslinya:

- **Opsi A v1 — clamp `fontSize` per item type** (`maxFontSizeFor` di
  `styling/copy-style.ts`) — direvert: user tidak mau ukuran dibatasi.
- **Opsi A v2 — `overflow-hidden` tambahan di overlay foto kartu**
  (`ProductCardShell.tsx`, `inset-2`) — direvert: ini malah mengurangi
  overlap ANTAR-zona di dalam kanvas, padahal user bilang overlap SESAMA
  item di dalam kanvas itu wajar/boleh.
- **Kesimpulan final** (lihat gotcha #14 di `templates-engine/TEMPLATE_ENGINE.md`):
  "tidak boleh keluar kanvas" sudah dijamin generik satu tempat — kotak
  `overflow-hidden` berukuran tetap di `CanvasPreview.tsx` yang membungkus
  `TemplateRenderer`. Tidak ada fix baru yang diperlukan untuk itu; yang
  terjadi di laporan bug itu cuma overlap di dalam kanvas, yang memang
  diterima sebagai trade-off dari kebebasan ukuran.
- **Opsi B — zona bisa di-resize vertikal manual** (dokumen ini) — masih
  berlaku sebagai ide terpisah, tidak tergantung pada kesimpulan di atas.

## Tujuan

User bisa menyesuaikan tinggi masing-masing zona (`header` / `product_card`
/ `footer`) secara manual lewat drag handle vertikal — mirip resize kolom
horizontal (`colSpan`) yang sudah ada — sebagai alternatif/pelengkap dari
`zoneScale` (yang cuma scale visual, bukan mengubah proporsi tinggi zona
sebenarnya).

## Kenapa ini BUKAN sekadar bugfix (beda kelas dari Opsi A)

Saat ini tinggi tiap zona murni hasil flexbox (`flex-col`, `justify-between`
atau `justify-center gap-4` di `TemplateCardChrome.tsx`) — auto dari
konten, tidak ada field tersimpan untuk "tinggi zona". Kalau mau jadi
resizable manual:

1. **Field baru di layout** — perlu properti baru di
   `TemplateElementLayout` (semacam `zoneHeightPct: {header, product_card,
   footer}`) untuk menyimpan hasil resize sebagai persisted state.
2. **UI handle baru** — drag handle vertikal antar zona di kanvas, dengan
   feedback visual (garis snap, dsb).
3. **Step diskrit, bukan bebas px** — permintaan eksplisit user: jangan
   freeform drag px-demi-px, karena itu gampang menghasilkan nilai yang
   janggal/tidak proporsional saat disimpan. Perlu ditentukan step yang
   masuk akal (misal per 5% atau per unit grid tertentu).
3. **Downstream impact** — sistem lain yang SEKARANG mengasumsikan tinggi
   zona otomatis dari flexbox perlu ditinjau ulang kalau tinggi jadi
   manual: `grid-pack.ts` (packRows/gridTrack), `timeline-constants.ts`
   (`getTimelineDefaultHeight`), `useTimelinePanel.ts` (`heightKey`) — semua
   ini baru saja dibenahi terkait filter `unplaced`/`hidden` di sesi
   sebelumnya (lihat gotcha terkait di `templates-engine/TEMPLATE_ENGINE.md`
   dan `AGENTS.md`), jadi perubahan di area ini berisiko tabrakan dengan
   fix yang sudah ada — perlu direview ulang, bukan ditambah begitu saja.

## Belum diputuskan (perlu didiskusikan lagi sebelum implementasi)

- Apakah resize ini per-template (tiap template preset override tinggi
  zona sendiri) atau per-project (berlaku ke semua template yang dipakai)?
- Step size yang pas untuk "diskrit tapi cukup fleksibel".
- Bagaimana interaksi dengan `zoneScale` yang sudah ada — apakah keduanya
  tetap terpisah (scale = visual, height = layout) atau saling menggantikan?
- Apakah kebutuhan "item lebih longgar ruang" itu benar-benar ada, atau
  cuma respons sesaat terhadap bug yang sekarang sudah dianggap non-issue
  (overlap di dalam kanvas itu diterima) — kalau begitu Opsi B murni
  nice-to-have, bukan kebutuhan mendesak.

## Status

Belum mulai coding. Jangan implementasi sebelum plan ini disetujui user
(ikuti alur wajib di `../roadmap-progress.md`) — terutama poin "step
diskrit" dan cakupan downstream di atas.
