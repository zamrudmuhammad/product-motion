# Roadmap Progress — indeks pekerjaan

Penghubung antara `roadmap.md` (rencana) dan catatan kerja harian.

Struktur:

- `progress/` — satu file per pekerjaan **yang sedang berjalan**. Nama file:
  `YYYY-MM-DD-<slug>.md`. Isi ringkas: tujuan, scope, status langkah, blocker.
  Saat selesai → pindahkan filenya ke `done/` (ubah judul jadi record selesai:
  apa yang dikerjakan, file yang tersentuh, hasil verifikasi).
- `done/` — arsip pekerjaan selesai, format sama. Jangan dihapus — ini jejak
  audit ringan untuk keputusan "kenapa dulu begini".

Aturan:

1. Jangan duplikasi isi `roadmap.md` — di sini hanya status eksekusi.
2. File progres boleh ditulis oleh agen mana pun; sebutkan tanggal & agen.
3. Fitur besar yang butuh spec penuh tetap lewat
   `editor/templates-engine/backlog/` (kontrak spec) — folder ini hanya
   pelacakan.

## Alur wajib untuk tugas roadmap (hint untuk agen)

Saat sebuah item di `roadmap.md` mau dikerjakan, JANGAN langsung coding:

1. **Buat plan MD dulu** — file baru bernama sesuai slug unik item roadmap
   (contoh item "Hide produk individual" → `progress/2026-09-07-hide-produk-individual.md`).
   Isi minimal: tujuan, scope, langkah, kriteria selesai — tulis & setujui
   dengan user SEBELUM implementasi.
2. **Sedang dikerjakan** → file plan itu hidup di `progress/` dan diperbarui
   tiap ada langkah baru (status, blocker, catatan keputusan). Nama file
   otomatis menjadi tanda item itu sedang berjalan.
3. **Done / verifikasi final** (kode lolos `tsc` + `biome` + uji visual user
   disetujui) → pindahkan file ke `done/`, ubah jadi record selesai: apa yang
   dikerjakan, file yang tersentuh, hasil verifikasi.
4. Sesudah pindah ke `done/`, centang kotak itemnya di `roadmap.md`
   (`- [ ]` → `- [x]`) dan perbarui bagian "Baru selesai" di file ini.

Exception: bugfix kecil / perbaikan dokumen tidak wajib plan MD — cukup
record di `done/` setelah selesai.

---

## Sedang berjalan

- [ ] 2026-09-06 — **Motion Panel Fase 1 (Card Transition)** — plan:
  `progress/2026-09-06-motion-panel.md` (APPROVED). Tereksekusi penuh
  + 4 revisi lanjutan (menu Transisi 0.2–2s + Auto, kapasitas dinamis
  `maxEffectiveXfadeSec`, preset-only 6 chip + baris Duration, grid 3×3
  icon). Verifikasi visual & export menunggu uji user; Fase 2 (Item
  Motion) belum mulai.
- [ ] 2026-09-06 — **Layers → Properties (tombol Layer mode productClipOnly)**
  — plan: `progress/2026-09-06-layers-to-properties.md` (APPROVED v3).
  Tereksekusi penuh (`properties/layers/` + tombol Layer + tab lift).
  Verifikasi visual menunggu uji user.
- [ ] 2026-09-08 — **Item overlay fallback saat ruang zona mentok** — plan:
  `progress/2026-09-08-zone-item-overlay-fallback.md` (APPROVED, kode selesai
  untuk header/footer + top-overlay product_card, lolos `tsc`/`biome`).
  Sesama item DI SATU ZONA saja, hanya fallback saat baris baru tidak muat,
  TIDAK ADA resize otomatis. `ResizeObserver` runtime measurement via
  `useElementHeight`/`row-overflow.ts`/`PlaceColumns.tsx`. Menunggu user tes
  browser sendiri (z-index order, presisi per-baris, threshold "mentok");
  scope zona "bottom" product_card belum dikonfirmasi.
- [ ] 2026-09-08 — **Zona bisa di-resize vertikal manual** — plan:
  `progress/2026-09-08-zone-vertical-resize.md` (DRAFT, belum disetujui,
  belum mulai coding). Muncul dari diskusi bug "item keluar canvas";
  kesimpulan final: itu sudah dijamin generik oleh `overflow-hidden` tetap
  di `CanvasPreview.tsx` (gotcha #14, `templates-engine/TEMPLATE_ENGINE.md`),
  bukan bug — dua percobaan fix (clamp `fontSize`, `overflow-hidden` di
  overlay kartu) sudah di-revert.

## Baru selesai (ringkasan)

> Catatan: 4 item di bawah selesai SEBELUM alur plan MD dibuat (2026-09-06) —
> ringkasan ini sengaja tidak punya record individual di `done/`.

- [x] 2026-09-06 — Audit gotcha engine: per-card hit-testing (gotcha #9/#10),
      context hook (#11), barrel safety (#12) + Scaling trigger barrel (opsi 3)
- [x] 2026-09-06 — Adaptive copy contrast (OKLab) + perbaikan default colors
- [x] 2026-09-06 — TemplateCardChrome + plan doc Shuffle One (retroaktif) +
      pin decay Arc; audit gotcha 1–8 (kode patuh)
- [x] 2026-09-06 — Template Filmstrip + card preset "None" + scale per zona +
      radius slider berkelipatan
