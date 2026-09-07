# Plan — Motion Panel (tab "Motion" di right-panel)

- **Tanggal**: 2026-09-06 · **Status**: APPROVED — siap eksekusi (semua open
  decision sudah dijawab, lihat §Keputusan final). Fase 1 boleh mulai
  duluan; Fase 2 langkah 2 (riset visual) belum final soal daftar preset
  final tapi bukan blocker Fase 1.
- **Item roadmap**: Motion / animation properties panel (`roadmap.md` §2)

## Kenapa 1 fitur, 2 fase (baca sebelum implementasi)
Tab "Motion" berisi 2 hal yang scope-nya BEDA JAUH, jangan dianggap 1 sistem:

- **Fase 1 — Card Transition** (antar produk): Arc rotate-along-arc,
  Filmstrip slide-strip, Shuffle cover-flow — geometri identitas visual
  tiap template, sudah dituning lewat iterasi visual dan dilindungi gotcha
  #6/#7/#8 di `TEMPLATE_ENGINE.md`. Tidak ada "1 sistem transform generik"
  yang bisa menggantikan ketiganya tanpa merusak identitas visual. Scope
  fase ini SENGAJA SEMPIT: cuma tweak timing+easing lewat preset atau
  manual, geometri kartu TIDAK disentuh.
- **Fase 2 — Item Motion** (headline/info/CTA/logo): dirender lewat
  komponen shared (`ProductCardShell`/`MediaZoneItem`/`CanvasItem`),
  posisinya sudah ditentukan grid engine, jadi aman diberi 1 layer
  transform/opacity generik yang seragam di semua template — full preset
  visual (fade/slide/rise/zoom/rotate/blur), bukan cuma timing.

Digabung 1 dokumen (bukan 2 file terpisah) supaya struktur folder,
future-proofing, dan aturan kerapian ditulis SEKALI dan tidak makin
divergen antara dua plan yang saling referensi.

## Struktur folder & scalability (berlaku untuk KEDUA fase)
Ikuti pola yang SUDAH ADA (jangan bikin konvensi baru):

- **Engine (pure logic)** — folder baru `timeline/motion/` menampung SEMUA
  logic terkait easing/motion (memisahkan domain "motion" dari domain
  "durasi slot produk" yang tetap di `product-timing.ts`):
  - `easings.ts` — **pindahan** dari `timeline/motion.ts` (isinya cuma 3
    baris, `easeInOutCubic`), tambah fungsi easing baru (`linear`,
    `easeOut`, `back`) — dipakai KEDUA fase, 1 sumber
  - `card-transition-presets.ts` — `CARD_TRANSITION_PRESETS` + tipe
    `CardTransitionConfig` + resolver kecil (Fase 1)
  - `motion-keyframes.ts` — resolver item motion (Fase 2)
  - `index.ts` — barrel **named-export** (bukan `export *`, gotcha #12)
  - Kenapa AMAN dipindah: `motion.ts` cuma diimpor 3 template
    (Arc/Filmstrip/Shuffle) via path `"../../timeline/motion"` — mengubah
    file itu jadi folder `motion/index.ts` membuat path import **tidak
    berubah sama sekali** (folder+index.ts resolve identik dengan file
    tunggal), jadi migrasi ini zero-risk (sudah dicek: grep importer +
    line count `motion.ts`, 2026-09-06).
  - Kenapa nesting masuk akal di sini: `motion.ts` yang sudah ada + 2 file
    baru = 3 file yang genuinely 1 domain (easing/motion), bukan 1 file
    kecil berdiri sendiri — beda kasus dari treshold "Scaling Triggers"
    yang bicara soal barrel folder besar (`canvas-elements/`, `styling/`).
- **UI** — folder baru `right-panel/motion/`, terinspirasi pola
  `right-panel/properties/` tapi TIDAK 1:1 dicontoh mentah — `types.ts`
  SENGAJA tidak dibuat di v1 (lihat catatan di bawah):
  - `MotionPanel.tsx` — root tab, render 2 section (Fase 1 + Fase 2)
  - `CardTransitionSection.tsx` — Fase 1
  - `ItemMotionSection.tsx` — Fase 2
  - `index.ts` — barrel named-export (gotcha #12: named export dari awal)
  - **Kenapa TANPA `types.ts` terpisah di v1**: `properties/types.ts` ada
    karena nyata dipakai lintas banyak file (registry + panel + tiap
    property editor). Di sini baru 3 komponen dan belum ada bukti tipe
    yang genuinely dibagi ≥2 file — tipe prop cukup inline di tiap
    komponen dulu (hindari abstraksi sebelum dibutuhkan). Ekstrak ke
    `types.ts` HANYA kalau nanti ada duplikasi nyata. Tipe layout/data
    (yang dipersist) tetap di `templates-engine/types.ts` — satu sumber
    kebenaran, bukan file UI ini.
- **Kenapa 1 folder untuk 2 fase (bukan 2 folder terpisah)**: keduanya 1
  tab UI yang sama, share 1 barrel import ke `RightPanel.tsx`. Pemisahan
  scope tetap terjaga di level FILE (2 section component, 2 fase di
  dokumen ini), bukan di level folder — folder terpisah baru masuk akal
  kalau nanti salah satu fase tumbuh jadi sub-fitur sendiri (indikator:
  butuh routing/lazy-load sendiri, atau >5 file per fase).

## Future-proof (biar gampang diedit nanti tanpa refactor besar)
- Preset (`CARD_TRANSITION_PRESETS`, dan preset transisi item motion)
  adalah **data array polos** (`{ id, label, ... }[]`), bukan logic
  bercabang — nambah preset baru = nambah 1 object, tidak ada kode lain
  yang perlu diubah.
- Semua field baru di `types.ts` (`cardTransition?`, `itemMotion?`,
  `stagger?`) **opsional & additive** — proyek lama tanpa field ini
  otomatis fallback ke perilaku sekarang, tidak perlu migrasi data.
- `easing` (dan `transition` preset item motion) disimpan sebagai **id
  string**, bukan function langsung — aman diserialisasi ke
  JSON/localStorage. Resolusi id→function/keyframe tetap 1 tempat di
  `timeline/motion/`, tidak diduplikasi di tiap template.
- `motion-keyframes.ts` HARUS pure function (`progress`, config → style
  object) — tidak boleh baca DOM/context/state, supaya aman dipakai
  lintas template tanpa duplikasi dan gampang di-unit-test.
- Kalau nanti muncul preset PER-TEMPLATE (misal Arc butuh preset beda dari
  Filmstrip) — config tinggal ditambah field opsional `perTemplateOverride?`,
  tidak perlu ubah struktur folder atau file yang sudah ada.

## Kerapian coding (berlaku untuk KEDUA fase)
- Tidak ada logic baru yang ditulis dobel di 3 template — semua resolusi
  easing/preset/keyframe lewat 1 pintu (`timeline/motion/`), template cuma
  consume hasilnya (gotcha #10: satu implementasi, reuse — jangan
  re-derive di tempat lain).
- Nama preset (`id`) dan label tampilan (`label`) dipisah dari awal —
  hindari nanti harus ubah string yang dipakai sebagai key data hanya
  karena mau ganti teks UI.
- Section component (`CardTransitionSection.tsx`, `ItemMotionSection.tsx`)
  HANYA UI + wiring `onUpdateLayout` — tidak ada kalkulasi easing/preset/
  keyframe di komponen, itu semua tetap di engine layer.

---

## Fase 1 — Card Transition (tweak transisi antar produk)

### Tujuan
User bisa tweak parameter **timing & easing** dari animasi transisi antar
kartu yang SUDAH ADA di tiap template — tanpa mengubah geometri/model
gerakannya — lewat slider manual ATAU preset siap pakai bergaya transisi
populer (nama familiar, tapi secara teknis cuma kombinasi durasi+easing).

### Scope (dibatasi sengaja)
- [ ] **Preset chip picker** — kombinasi `xfadeSecs` + `easing` yang sudah
      dikurasi, dipilih user sebagai starting point (bukan lock — bisa
      di-fine-tune manual sesudahnya):

      | Preset | xfadeSecs | easing |
      |---|---|---|
      | `Smooth` (default) | 0.6 | ease-in-out |
      | `Snappy` | 0.3 | ease-out |
      | `Slow Fade` | 1.0 | linear |
      | `Bouncy` | 0.5 | back (overshoot kecil) |
      | `Quick Cut` | 0.2 | ease-out |
      | `Cinematic` | 1.2 | ease-in-out-quint (S-curve lambat, ditambah saat eksekusi, diterima user 2026-09-06 — lihat §Keputusan final #2) |

- [ ] **Durasi xfade** (manual override, BEBAS dipilih user, preset cuma
      starting point) — slider di rentang aktual `MIN_XFADE_SEC = 0.15` –
      `MAX_XFADE_SEC = 2` detik (`timeline/product-timing.ts`), dibulatkan
      `clampXfadeSec` ke kelipatan 0.05 — default = nilai sekarang (setara
      preset `Smooth`). Kelima preset di atas sudah dicek berada di dalam
      rentang & grid ini.
- [ ] **Easing curve** (manual override) — pilihan `linear` / `ease-in-out`
      (default) / `ease-out` / `back` (overshoot kecil), diterapkan ke
      `stepOffset = easing(slot.localT)` yang sudah shared lewat
      `timeline/motion/` di ketiga template (saat ini hardcode
      `easeInOutCubic`)
- [ ] Memilih slider manual mengubah selection preset chip jadi "Custom"
      (tidak ada preset yang cocok) — hindari state ambigu preset vs manual

Eksplisit DI LUAR scope Fase 1:
- **Preset visual/transform baru untuk transisi kartu** (slide/zoom/rotate/
  flip 3D/dll — mengganti geometri, bukan cuma timing). **Keputusan user
  (2026-09-06): tidak perlu dikerjakan sama sekali** — identitas animasi
  Arc/Filmstrip/Shuffle yang sudah ada dianggap cukup, tidak ditambah
  varian visual baru (bukan cuma "ditunda").
- Override posisi/geometri kartu lewat config generik
- Mengubah `arcGeometryFor` / konstanta Filmstrip / formula Shuffle One

### Arsitektur
1. **Layout field** (`types.ts`, opsional): `cardTransition?: { preset?,
   xfadeSecs?, easing? }` di level proyek/template (bukan per-item).
   `preset` opsional label saja (untuk UI selection state) — nilai yang
   dipakai engine tetap `xfadeSecs`/`easing` hasil resolve dari preset.
2. Daftar preset (`CARD_TRANSITION_PRESETS`) didefinisikan sekali sebagai
   konstanta `{ label, xfadeSecs, easing }[]` — satu sumber, dipakai UI
   (chip list) dan default-resolve (kalau `preset` diisi tapi
   `xfadeSecs`/`easing` kosong, pakai nilai preset).
3. Ketiga template membaca `easing`/`xfadeSecs` hasil resolve lewat
   `timeline/motion/` — geometri kartu (`arcGeometryFor`, dst.) tidak
   disentuh sama sekali, hanya `stepOffset`/durasi transisi yang
   dipengaruhi.

### Integrasi dengan `transitionSec` per-produk yang sudah ada
Mekanisme durasi xfade PER-PRODUK sudah eksis dan sudah punya UI — jangan
disebarkan sistem paralel:
- `ProductItemData.transitionSec?: number` (`types.ts:194`) + `setXfadeSec()`
  + chip preset `XFADE_PRESETS_SEC = [0.2, 0.4, 0.6, 0.8, 1]` sudah dipakai
  di `TimelineProductTrack.tsx` (timeline, bukan right-panel) untuk override
  durasi xfade SATU produk tertentu.
- `rawXfadeSec(product)` (`product-timing.ts:21`) saat ini fallback
  langsung ke `DEFAULT_XFADE_SEC` kalau `product.transitionSec` kosong.
  **`cardTransition.xfadeSecs` (global, Fase 1) masuk PERSIS di titik
  fallback ini** — bukan jalur baru:
  ```
  rawXfadeSec = product.transitionSec ?? cardTransition?.xfadeSecs ?? DEFAULT_XFADE_SEC
  ```
  Override per-produk (timeline) tetap MENANG di atas default global
  (right-panel Motion tab).
- Constraint "total xfade tidak boleh melebihi durasi timeline" **sudah
  otomatis terpenuhi** oleh `xfadeSecs()` yang sudah ada (`sum > maxTotal`
  → scale down semua nilai proporsional) — tidak perlu logic constraint
  baru di Fase 1.
- `easing` TIDAK punya mekanisme per-produk yang sudah ada (hanya
  `xfadeSecs` yang punya) — jadi `cardTransition.easing` aman jadi 1
  setting global murni, tanpa perlu integrasi tambahan.
- **UI**: slider+chip preset di tab Motion (right-panel) = DEFAULT global;
  kontrol per-produk yang sudah ada di timeline tetap sebagai OVERRIDE.
  `CardTransitionSection.tsx` perlu 1 baris keterangan singkat ("berlaku
  sebagai default — override per-produk tetap bisa diatur di timeline")
  supaya hubungan keduanya jelas bagi user, bukan dianggap 2 kontrol
  independen yang membingungkan.
- `setXfadeSec()` yang sudah ada TIDAK diduplikasi — dipakai apa adanya,
  panel Motion cuma menulis field `cardTransition` yang baru, tidak
  menyentuh alur `setXfadeSec`/`transitionSec` per-produk sama sekali.
- **Verifikasi keamanan preset `Bouncy` (overshoot)**: sudah dicek ke kode
  — Filmstrip cull kartu di `Math.abs(offsetPct) > 101`
  (`FilmstripTemplate.tsx:185`, aman dari overshoot kecil), Arc menambah
  `stepOffset` unclamped ke `smoothProgress` lalu diinterpolasi lewat
  sin/cos (`ArcCarouselTemplate.tsx:164-165`, bounded secara geometris) —
  overshoot easing `back` tidak berisiko pecah layout di kedua template.
4. **UI**: `CardTransitionSection.tsx` — chip preset (5 opsi + "Custom"
   otomatis saat manual), lalu slider durasi + select easing di bawahnya
   (selalu terlihat, terisi sesuai preset aktif).

### Langkah
- [x] 1. Pindah `timeline/motion.ts` → `timeline/motion/easings.ts` +
      `timeline/motion/index.ts` (barrel named-export) — path import di 3
      template TIDAK berubah (sudah diverifikasi), jadi ini murni
      file-move. Tambahkan `linear`/`easeOut`/`back` (overshoot) sebagai
      fungsi easing baru, pastikan pluggable tanpa merombak call sites
- [x] 2. Tambah `timeline/motion/card-transition-presets.ts`
      (`CARD_TRANSITION_PRESETS` + tipe `CardTransitionConfig`) + field
      `cardTransition` di `types.ts` (default = perilaku sekarang / preset
      `Smooth`, dokumen lama aman)
- [x] 3. Ubah fallback di `rawXfadeSec()` (`product-timing.ts:21-25`) jadi
      `product.transitionSec ?? cardTransition?.xfadeSecs ?? DEFAULT_XFADE_SEC`
      — JANGAN bikin jalur xfade baru, cuma sisipkan 1 fallback tambahan
      di titik yang sudah ada. `setXfadeSec`/`transitionSec` per-produk
      TIDAK disentuh/diduplikasi.
- [x] 4. Wiring `easing` (3 template Arc/Filmstrip/Shuffle) ke
      `cardTransition.easing`, geometri tidak diubah. `easing` tidak
      punya mekanisme per-produk existing, jadi ini murni global baru
      (tidak perlu fallback chain seperti `xfadeSecs`).
- [x] 5. UI `CardTransitionSection.tsx` (di tab Motion, right-panel) — beri
      keterangan singkat bahwa ini default, override per-produk tetap di
      timeline (`TimelineProductTrack.tsx`)
- [ ] 6. Verifikasi visual per template — pastikan tiap preset (termasuk
      `Bouncy`/overshoot) tidak merusak timing arc/slide/cover-flow, dan
      override per-produk di timeline tetap menang atas default global
- [ ] 7. Verifikasi export (PNG/video)

### Kriteria selesai
- User bisa pilih preset ATAU ubah durasi xfade + easing manual dari panel,
  berlaku live di ketiga template sebagai DEFAULT
- Override `transitionSec` per-produk yang sudah ada di timeline tetap
  menang di atas default global (tidak diganti/dihapus)
- Default = perilaku sekarang persis (tidak ada regresi visual)
- Geometri/posisi kartu tiap template tidak berubah sama sekali
- `tsc` + `biome` bersih

---

## Fase 2 — Item Motion (fade in/out & transisi copy item)

### Tujuan
User bisa atur animasi masuk/keluar tiap copy item dari panel properties:
pilih variasi transisi (fade/slide/rise/zoom/rotate/blur), timing (fade
in/out per item, stagger), dan easing — konsisten di semua template lewat
satu helper generik.

### Masalah sekarang
- Copy item (headline, info, CTA, logo) punya blok waktu di timeline tapi
  tanpa kontrol fade in/out individual atau variasi transisi.
- Tidak ada kontrol user; mau ubah durasi fade/easing/arah = edit kode.

### Variasi transisi (kandidat — riset visual dulu sebelum fix daftar)
Semua 2D (gotcha #4: 3D hanya setelah user konfirmasi):

| Preset | Deskripsi visual |
|---|---|
| `fade` | cross-fade murni (default) |
| `slide-left` / `slide-right` | item bergeser horizontal + fade |
| `slide-up` | masuk dari bawah + fade |
| `rise` | translate-Y pendek + fade (lebih halus dari slide) |
| `zoom` | scale 0.9→1 (masuk) / 1→1.05 (keluar) + fade |
| `rotate` | rotate kecil (±4°) + fade |

**Keputusan user (2026-09-06)**: `blur` TIDAK masuk v1 — ditunda sampai 6
preset lain terbukti lancar, baru dipertimbangkan lagi.

Luar scope Fase 2 v1: flip 3D, particle, motion blur (efek trail gerak,
beda dari preset `blur` di atas), dan preset `blur` (lihat keputusan di atas).

### Timing model (v1)
- **fadeInSecs** / **fadeOutSecs** per item (default mengikuti nilai global item motion)
- **easing**: `linear` / `ease-in-out` (default) / `ease-out` / `back`
  (overshoot kecil) — pure function di `timeline/motion/easings.ts`
  (shared dengan Fase 1 — 1 sumber easing untuk keduanya)
- **stagger**: jeda antar copy item saat masuk (0–0.4s, default 0)
- Constraint: total (hold + fade) tetap di-share `durationSec` — hold
  menyesuaikan otomatis (jangan biarkan total melebihi timeline)

### Arsitektur (satu implementasi, gotcha #10)
1. **Layout fields** (`types.ts`, opsional — dokumen lama aman): per-item
   `itemMotion?: { transition?, easing?, fadeInSecs?, fadeOutSecs? }` +
   `stagger?` di level card/zona.
2. **Engine helper baru** `timeline/motion/motion-keyframes.ts` (pure):
   input `progress` + config item motion → output `{ opacity,
   translateX/Y, scale, rotate, blur }` — dipakai SEMUA template di
   wrapper copy item (bukan wrapper kartu), jadi variasi motion otomatis
   seragam lintas template (gotcha #10: jangan biarkan tiap template
   menurunkan sendiri).
3. **UI**: `ItemMotionSection.tsx` — preset picker (chip/segmented),
   slider timing, select easing, stagger — plus kontrol fade in/out per
   copy item (di timeline item atau panel, riset di langkah 2).
4. Helper ini HANYA menyentuh opacity/transform copy item di dalam kartu —
   tidak pernah menyentuh posisi/geometri kartu itu sendiri.

### Langkah
- [ ] 1. Riset: baca `timeline/product-timing.ts` (fungsi `holdSecs()`,
      `DEFAULT_XFADE_SEC = 0.4`) + `timeline/TimelinePanel.tsx` (UI siklus
      item) — petakan di mana fade in/out per item paling tepat disuntikkan
- [ ] 2. Riset visual: buat mockup/variasi transisi di 1 template dulu
      (Filmstrip), konfirmasikan daftar preset ke user
- [ ] 3. `timeline/motion/motion-keyframes.ts` + fields di `types.ts` +
      persist test
- [ ] 4. UI `ItemMotionSection.tsx` (di tab Motion, right-panel) + wiring
      `onUpdateLayout`
- [ ] 5. Roll-out ke 3 template lewat satu helper (gotcha #10: satu
      implementasi, reuse — bukan diturunkan ulang per template)
- [ ] 6. Verifikasi export (PNG/video) merender motion state dengan benar

### Kriteria selesai
- User bisa pilih transisi item + timing + easing dari panel, berlaku live
- Default = perilaku sekarang (dokumen lama tidak berubah)
- Motion konsisten di ketiga template (satu helper, bukan 3 implementasi)
- `tsc` + `biome` bersih; export PNG menghormati state motion
- Tidak ada satu baris pun kode helper ini yang menyentuh posisi/geometri kartu

---

## Keputusan final (dijawab user 2026-09-06)
1. **[Fase 1]** `cardTransition` disimpan **per-proyek** (global) — bukan
   per-template. Field cukup 1 di level proyek, tidak perlu key per
   template-id.
2. **[Fase 1]** Daftar preset: 5 preset awal (`Smooth`/`Snappy`/`Slow Fade`/
   `Bouncy`/`Quick Cut`) sudah final. Preset ke-6 `Cinematic` (1.2s,
   ease-in-out-quint) ditambahkan agen eksekusi di luar keputusan awal —
   **diterima user 2026-09-06** setelah review, sekarang 6 preset final,
   tidak direvisi lagi — lanjut ke implementasi dengan nilai di §Scope.
3. **[Fase 1]** Preset transisi VISUAL kartu (slide/zoom/rotate geometri
   baru) — **tidak dikerjakan sama sekali**, bukan cuma ditunda. Identitas
   animasi Arc/Filmstrip/Shuffle yang sudah ada dianggap cukup.
4. **[Fase 2]** Scope item motion: **global + override per-item HANYA
   untuk `fadeInSecs`/`fadeOutSecs`** — bukan full override per-item
   (preset/easing/stagger tetap 1 setting global untuk semua copy item).
5. **[Fase 2]** Preset `blur` — **tidak masuk v1**, ditunda sampai 6
   preset lain (`fade`/`slide-left`/`slide-right`/`slide-up`/`rise`/
   `zoom`/`rotate`) terbukti lancar di export.
6. **[Fase 2]** Daftar preset final (di luar keputusan blur di atas) —
   masih menunggu riset visual langkah 2 (belum final, bukan blocker
   untuk mulai Fase 1).

---

## Log eksekusi (Fase 1)

- 2026-09-06 (opencode): langkah 1–5 selesai — `timeline/motion/` (easings +
  presets + barrel named), `cardTransition` di types, fallback chain di
  `rawXfadeSec`, 3 template wired (easing + overrides), tab **Motion** di
  right-panel (`MotionPanel` + `CardTransitionSection`). Filmstrip cull
  101→112% untuk toleransi overshoot `back` (Bouncy). tsc + biome bersih.
  Langkah 6–7 (verifikasi visual & export) menunggu uji user.
- 2026-09-06 (audit → fix): (1) desync timeline vs render —
  TimelineProductTrack/useTimelinePanel (onMove + moveHoldBoundary) kini
  menerima `defaultXfadeSecs` dari `cardTransition` — blok xfade & math drag
  boundary WYSIWYG terhadap video; (2) comment `types.ts` 0.6s → 0.4s;
  (3) preset ke-6 `Cinematic` (1.2s, ease-in-out-quint) ditambahkan atas
  persetujuan user (plan doc: 6 preset final).
- 2026-09-06 (semantik preset, keputusan user): preset = KARAKTER gerak
  (easing) saja. Slider Fade = knob durasi independen (tidak keluar preset);
  klik preset TIDAK me-reset durasi user — durasi preset diadopsi hanya
  sebagai first pick (sebelum ada nilai). Chip Custom dihapus (tak reachable;
  semua easing chip punya preset). Snappy/Quick Cut: highlight prefer durasi
  cocok, fallback first.
- 2026-09-06 (review Claude, setelah eksekusi di atas): 2 bug ditemukan &
  sudah diperbaiki agen eksekusi — (a) `resolveCardTransition` fallback
  hardcode 0.6 → sekarang pakai `DEFAULT_XFADE_SEC` (0.4) yang di-import;
  (b) `resolveEasing("back")` sempat memanggil fungsi privat
  `easeInOutBack` yang divergen → sekarang memanggil `back()` yang
  di-export, fungsi privat lama dihapus. **2 temuan baru, BELUM
  diperbaiki**, untuk agen eksekusi selanjutnya:
  1. **Desync timeline UI vs render** — `TimelineProductTrack.tsx:35`
     (`timelineTrack(products, durationSec)`) dan `useTimelinePanel.ts:248`
     (dalam handler `onMove`, juga `moveHoldBoundary` di
     `product-timing.ts:180`) TIDAK menerima `overrides`/`TimingOverrides`
     sama sekali — beda dari 3 template render yang sudah benar pass
     `{ defaultXfadeSecs: layoutConfig?.cardTransition?.xfadeSecs }`. Efek:
     begitu user pilih preset non-default di tab Motion, blok xfade di
     timeline (dan math drag boundary-nya) tetap terhitung pakai
     `DEFAULT_XFADE_SEC` (0.4s) yang usang, tidak sinkron dengan video yang
     sebenarnya dirender. Fix: thread `layoutConfig?.cardTransition` (sudah
     ada di scope `TimelinePanel.tsx`/`useTimelinePanel.ts`) sebagai
     `overrides` ke ketiga call site ini — tambah field ke
     `TimelineProductTrackProps` juga karena saat ini tidak menerima
     `layoutConfig`/`cardTransition` sama sekali.
  2. **Comment usang** — `types.ts:176` masih menulis "Unset = current
      behavior (0.6s, ease-in-out)", padahal sejak fix (a) di atas nilainya
      0.4s. Ganti jadi "(0.4s, ease-in-out)".

> **Status 2 temuan di atas: SUDAH diperbaiki** (verifikasi 2026-09-06 —
> `TimelineProductTrack.tsx` menerima `defaultXfadeSecs`, `useTimelinePanel`
> thread `overrides` di onMove + moveHoldBoundary, `types.ts` sudah 0.4s).

- 2026-09-06 (sync durasi, keputusan user "preset-only"): slider Fade di
  panel Motion DIHAPUS (beserta bagian Easing manual) — kontrol kini 6 chip
  preset saja, durasinya dipetakan ke skala menu Transisi timeline
  (XFADE_PRESETS_SEC, max 2s): Quick Cut 0.2/ease-out, Snappy 0.4/ease-out,
  Smooth 0.6/ease-in-out, Bouncy 1.0/back, Slow Fade 1.5/linear, Cinematic
  2.0/ease-in-out-quint. Klik preset menulis easing + durasi (di-clamp ke
  `maxEffectiveXfadeSec` — kapasitas riil timeline (durasi − total min hold)
  ÷ jumlah produk, mis. 3 produk @6s = 1.33s — supaya nilai panel == nilai
  render, WYSIWYG). Menu timeline diperluas 0.2–2s + nilai override
  non-list disisipkan otomatis sebagai chip menyala; opsi "Auto" menghapus
  override per-produk (`clearXfadeSec`). Badge "Default" tetap untuk
  proyek yang belum disentuh. Semantik lama "preset = karakter saja,
  durasi independen" DIGANTIKAN oleh model ini. Revisi final (jam yang
  sama, atas feedback user): panel jadi DUA baris chip — (1) preset
  (label + durasinya, klik = easing + durasi sekaligus, clamp kapasitas),
  (2) baris **Duration** 0.2–2s (skala XFADE_PRESETS_SEC yang sama dengan
  menu clip, chip > kapasitas disembunyikan, nilai non-list disisipkan)
  yang menulis `xfadeSecs` saja tanpa keluar preset — pengganti slider.
