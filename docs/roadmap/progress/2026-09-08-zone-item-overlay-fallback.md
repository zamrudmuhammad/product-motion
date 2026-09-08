# Item overlay fallback saat ruang zona mentok — status: APPROVED (implementasi berjalan)

Ditulis: 2026-09-08, agen: Claude. Lanjutan dari diskusi "item keluar canvas"
— lihat gotcha #14 di `templates-engine/TEMPLATE_ENGINE.md` untuk konteks
kesimpulan sebelumnya (root cause "keluar canvas" sudah aman via
`CanvasPreview.tsx`; topik ini beda: bukan soal keluar-kanvas, tapi soal
BENTUK reaksi layout saat ukuran item membesar).

## Masalah yang mau diselesaikan

Sekarang, kalau ukuran item (misal Headline) membesar sampai tidak muat di
kolom/baris yang sama dengan item lain di zona yang sama (header/
product_card/footer), sistem penempatan (`grid-pack.ts`'s `packRows`)
selalu mendorong item yang tidak muat itu ke **baris baru** — ini bikin
zona itu butuh tinggi lebih dari yang tersedia, ujungnya zona lain ikut
terdorong (reflow) atau konten ter-crop di tepi kanvas.

User TIDAK mau ini diselesaikan dengan resize otomatis (font/objek
mengecil sendiri) — lihat keputusan final di gotcha #14. Yang diinginkan:
kalau baris baru itu sampai bikin zona kelebihan ruang, item yang
"kelebihan" itu JANGAN dikasih baris baru — biarkan dia numpuk (layer,
z-index) di posisi baris terakhir yang masih muat, jadi visualnya
tumpang-tindih beneran (bukan didorong terpisah rapi, bukan juga
di-crop/hilang).

Referensi visual dari user (checkmark vs X): dua kotak "Example" yang
BENAR itu saling overlap sebagian (teks tertimpa teks), bukan dua kotak
yang ditumpuk rapi bersebelahan tanpa overlap.

## Scope yang DISEPAKATI user (jangan lebih luas dari ini)

1. **Overlay HANYA sesama item DI DALAM SATU ZONA yang sama** (mis. dua
   item di header saling menimpa). TIDAK berlaku antar zona (header tidak
   boleh menimpa product_card, dst) — itu di luar scope, ditolak eksplisit
   oleh user di sesi ini.
2. **Overlay HANYA fallback saat ruang zona sudah mentok** (baris baru =
   kelebihan ruang) — user pilih opsi "Recommended" ini secara eksplisit,
   BUKAN opsi "kapan pun dua item bertabrakan ukurannya". Selama masih ada
   ruang untuk baris baru, behavior SEKARANG (anti-tabrakan, dorong ke
   baris baru) tetap dipertahankan apa adanya.
3. **TIDAK ADA resize otomatis apa pun** — font-size, scale, ukuran
   gambar/vector semua tetap seperti yang user set. Kotak seleksi (blue
   border box tiap item) BOLEH ikut overlap — itu konsekuensi wajar, bukan
   bug yang perlu ditangani terpisah.

## Kenapa ini butuh pengukuran DOM runtime (bukan cuma logika data)

`packRows` (`canvas-engine/grid-pack.ts:37-64`) murni menghitung INDEKS
baris (integer) dari data (`colSpan`/`placement`/`stackRow`) — dia tidak
tahu berapa piksel tinggi tiap baris nanti dirender; tinggi baris itu
auto dari konten (font, jumlah baris teks, dst), baru pasti setelah
benar-benar di-render browser. Supaya sistem tahu "ruang zona sudah
mentok", perlu ukur:

- Tinggi AKTUAL yang tersedia untuk zona itu (container box-nya).
- Tinggi AKTUAL yang dibutuhkan kalau semua baris hasil `packRows`
  ditempatkan normal (tidak overlay).

Ini perlu `ResizeObserver`/`getBoundingClientRect` yang re-run tiap kali
konten berubah (font diperbesar, teks diketik, gambar diganti, dll) —
fondasi teknisnya mirip pola "auto-fit" yang sempat didiskusikan (dan
DITOLAK) untuk resize-font, bedanya di sini tindakan koreksinya beda:
bukan mengecilkan apa pun, tapi MENGALIHKAN posisi render item yang
kelebihan.

## Rencana implementasi (draft, level tinggi)

1. **Ukur ruang & kebutuhan per zona** — hook baru (`useZoneOverlayFallback`
   atau serupa) yang menempel `ResizeObserver` ke wrapper zona
   (`ChromeZone` di `TemplateCardChrome.tsx`, dan container "top"/"bottom"
   overlay di `ProductCardShell.tsx`), mengukur tinggi container vs total
   tinggi baris yang di-`packRows`.
2. **Tentukan baris mana yang "mentok"** — dari baris-baris hasil
   `packRows` (diurutkan by row index), akumulasi tinggi tiap baris
   (perlu ukur tiap baris juga, bukan cuma total) sampai melebihi tinggi
   container; baris setelah titik itu ditandai "overflow".
3. **Reroute item overflow ke overlay** — untuk item yang row-nya
   ditandai overflow, alih-alih dapat `gridRow` baris barunya sendiri di
   `PlaceColumns.tsx`, dia dirender di `gridRow` BARIS TERAKHIR yang masih
   muat (row index dikunci ke row terakhir non-overflow), dengan z-index
   bertingkat (item yang lebih "kelebihan" duduk di atas) supaya urutan
   stacking konsisten & tidak flicker.
4. **Re-hitung reaktif** — perubahan ukuran (resize observer trigger)
   memicu ulang langkah 2-3, supaya kalau nanti ruang balik lega (item
   lain dikecilkan manual oleh user), overlay otomatis lepas lagi dan
   balik ke tata letak baris normal — konsisten dengan behavior lain di
   app ini (tidak ada state "terkunci", selalu derived dari layout saat
   ini).

## Belum diputuskan / perlu verifikasi visual (bukan bisa dipastikan dari kode saja)

- Urutan z-index yang "masuk akal" saat overlay (item mana di atas, mana
  di bawah) — perlu dicoba visual, tidak ada aturan baku yang jelas dari
  diskusi.
- Apakah pengukuran per-baris (bukan per-total-zona) cukup presisi untuk
  produk kasus nyata (teks multi-baris, gambar custom node berbagai
  ukuran) — kemungkinan perlu 1-2 iterasi tuning setelah dicoba di browser.
- Threshold "mentok" — apakah pas p sama dengan overflow 1px, atau perlu
  sedikit toleransi (buffer) supaya tidak trigger-untrigger di titik
  batas yang sangat tipis.

## Rencana pengujian

User akan test manual sendiri di Browser pane (bukan agen) — agen kasih
aba-aba kapan siap dicoba, tidak menyentuh Browser pane sendiri kecuali
diminta eksplisit (lihat `AGENTS.md` "Agent debugging workflow").

## Keputusan budget (setelah approval)

User pilih "Persentase tetap per zona" (bukan budget dinamis lintas-zona
real-time) untuk header/footer — lihat `ZONE_OVERLAY_BUDGET_PCT` di
`canvas-engine/row-overflow.ts` (`header: 0.3`, `footer: 0.2`, dari tinggi
kanvas). Untuk zona `product_card`, dipakai tinggi TERUKUR asli dari box
"well" foto (`cardRoot`'s `aspect-[3/4]` — sudah definite, bukan tebakan
persentase) via `useElementHeight`.

## Progress checklist

- [x] `canvas-engine/row-overflow.ts` — `ZONE_OVERLAY_BUDGET_PCT` +
      `rowOverlayCutoff(rowHeights, budgetPx)`.
- [x] `canvas-engine/useElementHeight.ts` — hook `ResizeObserver` generik.
- [x] `canvas-engine/PlaceColumns.tsx` — prop `budgetPx`, ukur tinggi
      tiap baris via ref, reroute baris overflow ke baris terakhir yang
      muat dengan z-index bertingkat.
- [x] `canvas-engine/index.ts` — export 2 modul baru.
- [x] `TemplateCardChrome.tsx` (`ChromeZone`, header & footer) — wire
      `budgetPx` dari `useElementHeight(canvas.rootRef) * ZONE_OVERLAY_BUDGET_PCT[zone]`.
- [x] `ProductCardShell.tsx` — wire `budgetPx` dari tinggi terukur asli
      box "well" foto (`useElementHeight(wellRef)`) ke `PlaceColumns` zona
      "top" (overlay di atas foto). Zona "bottom" (footer di bawah foto)
      SENGAJA belum diberi `budgetPx` — perlu konfirmasi user apakah scope
      itu termasuk juga sebelum ditambahkan.
- [x] `tsc --noEmit` + `biome check` bersih untuk semua file di atas.
- [ ] Test manual user di Browser pane (z-index order, presisi
      pengukuran per-baris, threshold "mentok") — lihat bagian "Belum
      diputuskan" di atas, belum diverifikasi visual.
- [ ] Konfirmasi scope zona "bottom" product_card (footer-di-bawah-foto)
      apakah perlu overlay fallback juga atau memang di luar scope.

## Status

APPROVED, implementasi kode selesai untuk header/footer + top-overlay
product_card. Menunggu user test manual di browser untuk verifikasi
visual (lihat checklist di atas) — agen tidak menyentuh Browser pane
sendiri per instruksi user.
