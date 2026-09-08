# Roadmap

Dokumen ringkas untuk pelacakan prioritas fitur product-show studio.

---

## 1. Preset Style Tombol (Prioritas Aktif)

Tujuan: pengguna bisa pilih gaya tombol siap pakai untuk CTA / showcase produk, tanpa styling manual dari nol.

### Scope
- [ ] Koleksi preset di `packages/ui` berbasis `buttonVariants` (`default`, `outline`, `secondary`, `ghost`, `destructive`, `link`) + size (`xs`, `sm`, `default`, `lg`, `icon-*`)
- [ ] Tambah varian preset showcase: `primary CTA`, `soft / muted`, `pill`, `with icon start/end`
- [ ] Inspector di studio (right-panel): dropdown preset + kontrol `variant`, `size`, `radius`, `icon`
- [ ] Token konsisten: `radix-nova`, base radius `0.875rem`, font DM Sans, icon Phosphor
- [ ] State light/dark (`.dark`) terverifikasi per preset
- [ ] Dokumentasi visual tiap preset (screenshot / story)

### Kriteria selesai
- Semua preset lolos di `apps/web` dan `packages/ui`
- Tidak ada nested card, radius & spacing ikut DESIGN.md
- Export (PNG/PDF) render tombol dengan benar

---

## 2. Upcoming

Backlog berikutnya, belum terjadwal:

- [ ] **Motion / animation properties panel** — tab baru "Motion" di right-panel, 2 fase dalam 1 plan:
  - **Fase 1 — Card transition** (antar produk): preset + tweak durasi xfade & easing dari animasi identitas tiap template (Arc/Filmstrip/Shuffle) — bukan preset visual baru, geometri kartu tidak disentuh
  - **Fase 2 — Item motion** (headline/info/CTA/logo): variasi transisi (fade/slide/rise/zoom/rotate/blur), timing, stagger, fade in/out per item
  - Plan: [`progress/2026-09-06-motion-panel.md`](./progress/2026-09-06-motion-panel.md) — status DRAFT
- [ ] **Hide produk individual** — user bisa sembunyikan produk dari timeline/canvas tanpa menghapusnya dari proyek (data produk tetap aman, toggle show/hide per produk di panel Produk; berguna untuk A/B pilih produk terbaik tanpa re-upload)
- [ ] **Produk library / storage produk** — alih-alih mengganti/menambah produk ulang setiap ganti brand atau membuat proyek baru, produk yang pernah ditambahkan tersimpan persisten (per-branded library di storage) dan user bisa memilih ulang dari daftar — tidak perlu upload ulang gambar/URL
- [ ] **Item overlay fallback saat ruang zona mentok** — kalau ukuran item
  membesar sampai tidak muat dapat baris baru di zona yang sama (header/
  product_card/footer masing-masing), item itu numpuk-layer (z-index) di
  posisi baris terakhir yang masih muat alih-alih didorong ke baris baru
  atau di-crop — tanpa resize otomatis apa pun. Plan:
  [`progress/2026-09-08-zone-item-overlay-fallback.md`](./progress/2026-09-08-zone-item-overlay-fallback.md) — status DRAFT, menunggu approval.
- [ ] **Zona bisa di-resize vertikal manual** — drag handle vertikal antar
  zona (header/product_card/footer), step diskrit (bukan freeform px),
  tersimpan sebagai layout state — alternatif/pelengkap `zoneScale`.
  Muncul dari diskusi bug "item keluar canvas" (kesimpulan final: itu
  sudah dijamin generik oleh `CanvasPreview.tsx`, bukan bug — opsi ini
  ide terpisah, kebutuhannya belum pasti). Plan:
  [`progress/2026-09-08-zone-vertical-resize.md`](./progress/2026-09-08-zone-vertical-resize.md) — status DRAFT, belum mulai.
- [ ] **Storage transparency & backup** — dokumentasikan + ekspos ke user di mana semua data studio tersimpan di browser (localStorage per key: produk, layout, background/shader, dsb.), apa batasnya (per-browser, bisa terhapus saat clear data), dan sediakan **backup/restore**: export seluruh state ke file JSON (atau zip) dan import kembali — supaya kerja user tidak hilang saat ganti browser/device dan menjadi fondasi migrasi ke produk library di atas
- [ ] Shader background #2: Mesh Gradient
- [ ] Shader background #3: Grain / Noise
- [ ] Filters / LUT (Duotone, Halftone)
- [ ] Particle effects (Confetti, Floating dust)
- [ ] Background versi video (upload lokal + Pexels video; loop muted di canvas, menumpang kanal `backgroundImage` / `baseBackground` yang sama seperti image)
- [ ] Preset CTA: blok ajakan siap pakai (headline + subtext + tombol) untuk canvas, gaya konsisten radix-nova
- [ ] Motion template library & export video
- [ ] Final brand name (pengganti placeholder "Product Show")

---

*Update file ini setiap kali prioritas berubah. Format checklist `- [ ]` agar progres mudah dipantau.*

> **Hint untuk agen**: sebelum mengerjakan item di roadmap ini, baca
> [`roadmap-progress.md`](./roadmap-progress.md) — wajib buat plan MD di
> `docs/roadmap/progress/` (nama sesuai slug item), pindahkan ke
> `docs/roadmap/done/` saat done/verifikasi final.
