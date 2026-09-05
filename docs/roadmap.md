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
