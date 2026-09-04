# Rencana: Browse BG Image dari Pexels

Status: `done` — terimplementasi 2026-09-04. Scope v1 Pexels (Unsplash ditunda sebagai provider ke-2).

Referensi: `apps/web/src/routes/studio/-components/studio/editor/right-panel/BackgroundTabs.tsx:292-330` (blok `tab === "image"` saat ini).

---

## 1. Goal

Di tab `Background > Image`, selain `Upload gambar` lokal, pengguna bisa klik `Browse Pexels` → popup search + grid → klik foto untuk dipakai sebagai background canvas.

Keputusan provider: **Pexels, bukan Unsplash** untuk v1.

- Key gratis + instan dari `pexels.com/api`, tanpa review app.
- Auth simpel: header `Authorization: API_KEY`.
- Limit lega: `200 req/jam, 20.000 req/bulan` (Unsplash demo ~50/jam).
- Hanya butuh 2 endpoint: `GET /v1/search` dan `GET /v1/curated`.

---

## 2. UX Flow (v1)

Flow lama tidak dihapus, hanya ditambah:

```text
[preview h-16 saat ini — klik = ganti file lokal]
[Upload gambar] [Browse Pexels...]
```

Klik `Browse Pexels` → `Dialog` tengah (`max-w-lg`):

- Header: judul `Browse Pexels` + tombol close + label `Photos provided by Pexels`.
- Search field: debounce 400ms, placeholder `Cari: sneaker, studio, gradient...`, Enter untuk search.
- Default (belum ketik): grid `curated` 21 foto.
- Grid 3 kolom, thumb `src.medium`, `aspect-[3/4]`, hover zoom + overlay nama fotografer.
- Klik foto → `applyImage(src.large2x)` + tutup dialog + persist `imageUrl`.
- Tiap item: `Photo by {photographer}` link ke `photographer_url` (tab baru) — untuk kepatuhan lisensi Pexels.
- Pagination: tombol `Load more` (`page+1`, append, dedupe by `id`). Bukan infinite-scroll di v1.
- State: `loading` (skeleton 6 kotak), `empty`, `error` (key hilang / rate-limit + tombol `Coba lagi`).
- A11y: `aria-label` tiap kontrol, Esc tutup, focus trap bawaan Radix. Ikuti pola `AlertDialog` di `LeftPanel.tsx`.

---

## 3. Struktur Folder (final: `editor/features/pexels/`)

Keputusan: **langsung `features/pexels/`**, tanpa lapisan `stock/` / `providers/` / registry. Alasan (YAGNI):

- Hari ini cuma 1 provider. Registry + tipe generik (`MediaPhoto`, `providers.ts`) adalah abstraksi untuk masalah yang belum ada.
- Lapisan di `features/shaders/` (`gl-engine/`, `registry/`, `ui-inspector/`) ada karena memang sudah N shader + N lagi di roadmap. Pexels sendirian belum butuh itu.
- Kalau Unsplash tiba nanti: buat `features/unsplash/` dengan bentuk sama, lalu ekstrak yang terbukti sama (misal grid hasil search, hook debounce) — abstraksi lahir dari 2 contoh nyata, bukan prediksi.
- Tetap patuh `docs/shader-architecture-plan.md`: fitur tinggal di `editor/features/`, `right-panel/` hanya konsumen. Flat tapi pisah concern (komponen / hook / tipe di file sendiri, tanpa mixed export).

```text
src/routes/studio/-components/studio/editor/
  right-panel/
    BackgroundTabs.tsx              # slim: switcher Solid/Gradient/Image/Deco + shader (konsumen saja)
                                    # tab === "image" → render <BackgroundImageSection /> dari features/pexels
  features/
    shaders/                        # (ada, tidak tersentuh)
    pexels/                         # 🌟 baru — cermin lapisan shaders, tanpa registry palsu
      index.ts                      # barrel: section + dialog + hook + types
      types.ts                      # PexelsPhoto, PexelsSearchResponse (tanpa tipe generik)
      api/                          # LAPISAN DATA (cermin gl-engine/: zero UI)
        pexels-client.ts            # fetch ke serverFn kita, BUKAN langsung ke api.pexels.com
        pexels.server.ts            # createServerFn GET: search + curated, baca PEXELS_API_KEY
      ui/                           # LAPISAN UI (cermin ui-inspector/)
        BackgroundImageSection.tsx  # preview + Upload lokal + tombol Browse (pindahan blok tab==="image")
        PexelsPickerDialog.tsx      # Dialog + search + grid + load more + kredit fotografer
        usePexelsSearch.ts          # hook state: query, page, photos, loading, error, debounce + AbortController

packages/ui/src/components/
  dialog.tsx                        # via `pnpm dlx shadcn@latest add dialog` (preset radix-nova)
```

Kenapa 2 subfolder (`api/` + `ui/`) dan bukan flat 7 file:

- Rahasia kerapian `shaders/` bukan jumlah foldernya, tapi **satu folder = satu alasan berubah**: `gl-engine/` (runtime, zero UI) vs `ui-inspector/` (form) vs `registry/` (koleksi). Kita cerminkan lapisannya, bukan jumlahnya.
- `api/` tidak boleh import React/komponen — gampang dites dan dipakai ulang (nanti foto produk pakai client yang sama tanpa bawa dialog).
- `ui/` boleh import `api/` + `types.ts`, tidak sebaliknya (aturannya satu arah, gampang dilint manual).
- `registry/` sengaja **tidak** dibuat — itu untuk koleksi N item (N shader). Satu provider belum butuh katalog; bikinnya nanti saat provider ke-2 tiba.
- Root `pexels/` tinggal 2 file kontrak (`index.ts`, `types.ts`) — dari luar cukup `import { BackgroundImageSection } from "features/pexels"`.

Alternatif yang ditolak:

- ❌ `right-panel/background/image/` — fitur terjebak di layout kanan, tidak reusable, melanggar spirit "Zero Pollution di level rute".
- ❌ `features/stock/` + `providers/` + registry — premature abstraction untuk 1 provider.
- ❌ `features/background/` — terlalu spesifik background; padahal dialog Pexels generik dan nanti bisa dipakai foto produk juga.

Jalur migrasi saat provider ke-2 tiba (dipikirkan, tidak dikerjakan sekarang):

1. Duplikat pola ke `features/unsplash/` (murah, eksplisit).
2. Begitu ada 2 dialog/hook yang mirip, ekstrak yang samanya (misal `PhotoGrid.tsx`, `useStockSearch.ts`) — waktu itu baru layak ada `features/stock/` atau `features/shared/`.

Aturan repo yang dipatuhi:

- Komponen vs logic dipisah (parent koordinasi, section UI di sibling, state di `use*.ts`, tipe di `*-types.ts`).
- `dialog.tsx` ikut gaya `radix-nova` (`data-slot`, `rounded-lg`, `radix-ui` import).
- `localStorage` tetap di-guard `typeof window` / dalam `useEffect` (SSR TanStack Start).
- Key persist lama `studio.backgroundImage` dipertahankan; kalau bentuk data berubah, bump ke `studio.backgroundImage:v1` sesuai `storage.ts`.

---

## 4. API Design (server proxy wajib)

Key tidak boleh masuk bundle client. Alur: `browser → serverFn kita → api.pexels.com`.

```text
PexelsPickerDialog
  → usePexelsSearch
    → pexels-client.searchPexels({ query, page, per_page: 21 })
      → pexels.server.ts (createServerFn GET)
        → GET https://api.pexels.com/v1/search?query=&page=&per_page=21
          header: Authorization: PEXELS_API_KEY
        → GET https://api.pexels.com/v1/curated?page=&per_page=21 (default)
```

Tipe inti (`features/pexels/types.ts`):

```ts
type PexelsSrc = { original: string; large2x: string; large: string; medium: string; small: string };
type PexelsPhoto = { id: number; alt: string; photographer: string; photographer_url: string; src: PexelsSrc };
type PexelsSearchResponse = { photos: PexelsPhoto[]; page: number; per_page: number; total_results: number; next_page?: string };
```

`pexels.server.ts`:

- Baca via `import { env } from "cloudflare:workers"` → `env.PEXELS_API_KEY` (ikuti pola `src/lib/auth.server.ts`) — single source of truth, tanpa fallback `process.env` (terbukti dead code: setelah fallback dihapus 2026-09-04, dialog tetap load 21 foto dari `.dev.vars` via workerd env).
- Key kosong → throw `500 PEXELS_API_KEY missing` (client tampilkan error ramah, upload lokal tetap jalan).
- Forward `X-Ratelimit-*` untuk observabilitas, jangan log key.
- Return response Pexels apa adanya (tidak di-remap).

Env (flow: push GitHub → isi secret manual di dashboard):

- Lokal: `apps/web/.env` (Vite) + `apps/web/.dev.vars` (workerd) — keduanya gitignored, jangan pernah commit.
- Contoh public: `apps/web/.env.example` → `PEXELS_API_KEY=` kosong.
- Produksi: dashboard Cloudflare → Workers & Pages → worker `web` → Settings → Variables and Secrets → Add `PEXELS_API_KEY` sebagai **Secret** (encrypted) → Save → Redeploy. Alternatif CLI: `wrangler secret put PEXELS_API_KEY` dari `apps/web`.
- Tipe: `PEXELS_API_KEY?: string` sudah ditambahkan di `apps/web/worker-configuration.d.ts`.
- Thumb pakai `src.medium`, apply ke canvas pakai `src.large2x`.

---

## 5. Coding Steps (urutan)

- [x] 1. Primitif `dialog.tsx` ke `packages/ui` (`shadcn add dialog`, import `cn` diperbaiki ke `@product-show/ui/lib/utils`; overwrite `button.tsx`/`package.json` dari CLI di-revert).
- [x] 2. `features/pexels/types.ts` + `api/pexels.ts` (digabung: serverFn langsung callable, tanpa `pexels-client.ts` terpisah).
- [x] 3. `features/pexels/api/pexels-server.ts` (`getPexelsApiKey()` via `cloudflare:workers`, cermin `auth.server.ts`; fallback `process.env` guarded).
- [x] 4. `features/pexels/ui/usePexelsSearch.ts` (debounce 400ms, requestId anti-race, `loadMore` append + dedupe).
- [x] 5. `features/pexels/ui/PexelsPickerDialog.tsx` + `index.ts` barrel export.
- [x] 6. `features/pexels/ui/BackgroundImageSection.tsx` (pindahan blok image + persist + tombol Browse).
- [x] 7. `right-panel/BackgroundTabs.tsx` dipangkas 343 → ~270 baris, tab image render `<BackgroundImageSection />`.
- [x] 8. Env ✅ (`.env` + `.dev.vars` gitignored, `.env.example` placeholder, secret via dashboard) + dokumen ini `done`.

Deviasi dari rencana (tercatat): tanpa `api/pexels-client.ts` — `searchPexelsPhotos` (serverFn) langsung dipanggil hook; tanpa `providers/`/registry (YAGNI, lihat §3).

Non-goal v1: download-tracking Pexels, favorit/history, filter orientation/warna, video, provider Unsplash.

---

## 6. Peta Inject di Editor (titik suntik + aliran data)

`RightPanel.tsx:216-229` sudah rapi dan tidak disentuh — section Background cuma header + `<BackgroundTabs onBackgroundChange onBaseBackgroundChange />`. `BackgroundTabs.tsx` (343 baris) dipangkas jadi switcher tipis; inject cuma **1 titik**: `tab === "image"` → render `<BackgroundImageSection />` dari `features/pexels`.

Satu foto Pexels mengalir lewat **2 kanal** (kerjaan `applyImage`, ikut pindah ke section — keduanya wajib dipanggil):

```text
StudioPage.tsx:25  useEditorState()
   ├─ :70  <CanvasPanel> ──→ CanvasPreview.tsx
   └─ :87  <RightPanel onBackgroundChange(:93) onBaseBackgroundChange(:94)>
               └─ RightPanel.tsx:223 <BackgroundTabs ...>
                     └─ tab "image" → ★ <BackgroundImageSection /> (BARU)
                            ├─ Upload lokal (FileReader, pindahan kode lama)
                            └─ [Browse Pexels] → <PexelsPickerDialog />
                                   └─ klik foto → applyImage(url):
                                        ├─ Kanal 1: onBackgroundChange({backgroundImage:url...})
                                        │    → useEditorState.ts:279 setBackgroundStyle (+undo history)
                                        │    → CanvasPreview.tsx:116 div style={backgroundStyle} (shader OFF)
                                        └─ Kanal 2: onBaseBackgroundChange({kind:"image", url})
                                             → useEditorState.ts:286 setBaseBackground (tanpa history)
                                             → CanvasPreview.tsx:123 <ShaderBackgroundCanvas baseBackground>
                                                (shader ON, via texture-loader rasterizeBaseBackground)
```

Tidak ada kabel baru ke canvas — foto Pexels otomatis tampil di DOM, shader WebGL, undo, dan export karena menumpang 2 kanal yang sudah ada. Persist URL di `localStorage` key `studio.backgroundImage` (logic restore ikut pindah ke section).

---

## 7. Verifikasi

- `pnpm --filter web typecheck` + `biome check` (pre-commit hook sudah cover).
- Manual: Studio → Style → Background → Image → Browse → search `sneaker` → grid <1.5s → klik → canvas + preview ganti → reload → persist.
- Cabut key → dialog error ramah, upload lokal tetap jalan.
- Network: tidak ada request browser langsung ke `api.pexels.com`, tidak ada key bocor di bundle.

---

## 8. Open Questions (sudah terjawab)

1. ~~Key disimpan di `.env` lokal + Cloudflare secret `PEXELS_API_KEY` — setuju?~~ ✅ Ya. Lokal: `.env` + `.dev.vars` (gitignored). Produksi: isi manual sebagai Secret di dashboard Cloudflare → Redeploy.
2. Default grid portrait `per_page=21` (pas 7×3) — setuju, atau mau 30?

---

## 9. FASE 2 (revisi popup — belum diimplementasi)

Revisi 2026-09-04: fetch eksplisit (Enter/tombol, tanpa debounce), template final 5 opsi, foto aktif + kredit di section, jawaban resolusi > dpr2.

### 9.1. Fetch hanya saat Enter / tombol Search (tanpa auto-fetch)

- Buka popup pertama kali → idle state, **0 request** (menggantikan rencana curated-otomatis).
- Mengetik **tidak** fetch (debounce 400ms dihapus). Fetch jalan saat: tekan **Enter** di input, atau klik tombol **Search** di samping input.
- `ui/usePexelsSearch.ts`: hapus debounce effect; tambah `submit()` (pakai `templateRef` + `queryRef` terakhir, reset ke page 1). `loadMore`/`retry` tetap. `hasStarted` true setelah submit pertama.
- Idle state (`!hasStarted`): teks panduan saja (tanpa chip contoh — dipotong saat audit YAGNI 2026-09-04).
- Ganti template: **diam selalu** (keputusan 2026-09-04) — tidak pernah auto-refetch, berlaku pada Enter/button berikutnya.

### 9.2. Dropdown template keyword di samping search input (final)

Komposisi query yang dikirim ke Pexels: **`{Template} {Keyword User}`**. Contoh: template `Background` + user ketik `sneaker orange` → query `Background sneaker orange`.

- UI: baris `flex gap-1.5` berisi `<select>` template (lebar fix ~110px, gaya samakan select `Lens Mode`/`Effect` di shader inspector) + input search (flex-1) + tombol **Search** (icon `MagnifyingGlass`, `size-8`, ghost/border). Enter di input = submit (bungkus dalam `<form onSubmit>`).
- Daftar template **final** (tanpa opsi `Semua`):
  ```ts
  const PEXELS_QUERY_TEMPLATES = ["Background", "Texture", "Gradient", "Studio", "Minimalist"] as const;
  ```
  Default: `Background`. Konstanta di `ui/PexelsPickerDialog.tsx` (pindah ke `types.ts` bila dipakai ulang).
- Aturan komposisi (di hook, server tetap terima string `query` apa adanya — tanpa perubahan `api/`):
  ```text
  template="Background", user=""        → "Background"  (fetch, hasil umum)
  template="Background", user="sneaker" → "Background sneaker"
  ```
  Query kosong total tidak mungkin (template selalu terisi) — tombol Search selalu aktif.
- Tampilkan query final sebagai teks kecil di bawah bar (`Mencari: "Background sneaker"`) agar user paham yang dikirim.
- Pilih foto → apply seperti v1 + tandai sebagai foto aktif (lihat 9.4).

### 9.3. Resolusi pixel yang disediakan Pexels

Setiap foto API mengembalikan **8 varian URL** di `src` (sumber: docs Pexels + help center). Dimensi foto asli tersedia di `photo.width` / `photo.height`.

| Varian | Ukuran | Kegunaan di app |
|---|---|---|
| `original` | full resolusi (mis. 3024×3024, tanpa kompresi) | ❌ jangan dipakai langsung (berat, boros bandwidth) |
| `large2x` | `w=940&h=650&dpr=2`, compress | ✅ **apply ke canvas** (sekarang) |
| `large` | `w=940&h=650`, compress | cadangan apply (layar non-retina) |
| `medium` | `h=350`, compress | ✅ **thumbnail grid** (sekarang) |
| `small` | `h=130`, compress | terlalu kecil, skip |
| `portrait` | crop `800×1200` | kandidat apply untuk canvas 9:16 (lihat catatan) |
| `landscape` | crop `1200×627` | kandidat apply untuk canvas landscape |
| `tiny` | crop `280×200` | placeholder/skeleton, skip |

Catatan:

- Semua varian (kecuali `original`) sudah `auto=compress&cs=tinysrgb` — hemat bandwidth otomatis.
- `types.ts` v1 belum memuat `portrait`/`landscape` → sengaja **tidak** ditambah di FASE 2 (audit YAGNI 2026-09-04: tanpa pemakai karena apply tetap `large2x`; tambahkan saat putusan aspectRatio diambil).
- **Yang lebih tinggi dari `large2x`?** Hanya `original` (full `width`×`height` asli, mis. 3024×3024 s/d 6000px, tanpa kompresi). Tidak ada varian `large3x` bawaan. Alternatif: rakit URL custom dengan parameter CDN yang sama seperti preset (`?auto=compress&cs=tinysrgb&w=1920`) — images.pexels.com menghormatinya (preset-nya sendiri dirakit begitu), tapi ini di luar kontrak resmi docs, jadi perlakukan sebagai opsi eksperimental.
- Rekomendasi (keputusan 2026-09-04): tetap `large2x` untuk apply — cukup untuk canvas preview + export 1080, ringan, resmi.
- Custom ukuran via parameter URL (`?w=&h=&fit=crop`) tidak dipakai kecuali diputuskan di §9.6.

### 9.4. Foto aktif + kredit di section (nest tetap rapi)

Screenshot: preview h-16 yang sudah terisi foto Pexels (gunung) perlu (a) penanda bahwa itu foto Pexels yang aktif, dan (b) kredit fotografer di bawahnya. Upload lokal tetap tanpa kredit.

- State foto aktif tinggal di `features/pexels/ui/` (tidak bocor ke `right-panel/`). Agar section tidak gemuk, state + persist diekstrak ke hook baru **`ui/useBackgroundImage.ts`** (cermin `usePexelsSearch.ts`: non-UI logic di hook, komponen hanya render):
  ```text
  features/pexels/
    index.ts / types.ts
    api/   pexels.ts, pexels-server.ts      # tanpa perubahan
    ui/
      useBackgroundImage.ts   # ★ baru: { active, selectUpload(file), selectPexels(photo), clear? }
      BackgroundImageSection.tsx  # render preview + tombol + kredit + dialog
      PexelsPickerDialog.tsx      # + prop activePhotoId → badge "Aktif" di grid
      usePexelsSearch.ts          # + template + submit eksplisit (§9.1–9.2)
  ```
- Bentuk persist baru (aturan repo: key berversi, lihat `storage.ts`). Key baru **`studio.backgroundImage:v1`** berisi:
  ```ts
  type PersistedBgImage =
    | { kind: "upload"; url: string }                       // data-URI / file lokal
    | { kind: "pexels"; url: string; photo: { id: number; photographer: string; photographer_url: string; alt: string } };
  ```
  Migrasi: baca `:v1` dulu; bila kosong, fallback baca key lama `studio.backgroundImage` (string) sebagai `{ kind: "upload", url }` — lalu tulis ke `:v1` agar migrasi sekali jalan. URL Pexels CDN pendek, aman untuk localStorage (asimetri base64-upload vs URL dicatat sebagai known limitation, failure tetap non-fatal via try/catch seperti sekarang).
- `BackgroundImageSection.tsx`:
  - Bawah preview: bila `active.kind === "pexels"` → tampil `Photo by {photographer} on Pexels` (link ke `photographer_url` + link foto via id `pexels.com/photo/{id}/`), text-[10px] muted. Bila `upload` → tidak tampil.
  - Teruskan `activePhotoId={active.kind === "pexels" ? active.photo.id : null}` ke dialog.
- `PexelsPickerDialog.tsx`: item grid yang `id === activePhotoId` dapat ring `ring-2 ring-foreground` + badge `Aktif` (tidak bisa diklik ulang? tetap bisa — klik = re-apply, harmless). Prop baru, tanpa perubahan kontrak lain.
- Kanal canvas tidak berubah: `onImageChange(url)` tetap string URL ke `applyImage` (§6).

### 9.5. Coding steps FASE 2 (revisi)

- [x] 1. `types.ts`: `PexelsQueryTemplate` + `PEXELS_QUERY_TEMPLATES` (5 opsi final). (`portrait`/`landscape` dipotong — audit YAGNI.)
- [x] 2. `usePexelsSearch.ts`: `template`/`setTemplate`, komposisi query, `submit()` eksplisit, debounce + fetch-on-mount dihapus, `submittedQuery` sebagai penanda idle.
- [x] 3. `PexelsPickerDialog.tsx`: baris select + input + tombol Search (`<form onSubmit>`), idle state teks panduan (tanpa chip — audit YAGNI), label `Mencari:`, prop `activePhotoId` + badge.
- [x] 4. `useBackgroundImage.ts` (baru) + persist `:v1` + migrasi key lama sekali jalan. Cleanup pasca-review: single `JSON.parse`, hapus legacy key setelah tulis `:v1` sukses (termasuk saat `:v1` sudah valid), handler disatukan ke pola ref.
- [x] 5. `BackgroundImageSection.tsx`: pakai hook baru, kredit di bawah preview, teruskan `activePhotoId`.
- [x] 6. Verifikasi 2026-09-04: buka dialog → idle, 0 foto; tombol Search → `query=Background+green+leaves`, label `Mencari:`; pilih → preview + kredit; buka ulang + search → badge `Aktif`; reload → preview + kredit persist; `typecheck` + `biome check` hijau. Catatan desain (intentional): klik Search dengan query sama = pencarian ulang dari page 1.

### 9.6. Open questions FASE 2 (terjawab 2026-09-04)

1. ~~Fetch trigger~~ ✅ Enter/tombol saja, debounce dihapus total.
2. ~~Ganti template~~ ✅ Diam selalu — berlaku pada Enter/button berikutnya.
3. ~~Resolusi apply~~ ✅ Tetap `large2x`.
4. ~~Persist foto aktif~~ ✅ Key `:v1` + migrasi sekali jalan.

---

## 10. FASE 3 (strip foto aktif di dialog — belum diimplementasi)

Goal: di dialog Browse Pexels, paling atas tampil foto Pexels yang sedang aktif (bila ada) + kredit fotografernya — agar user tahu background apa yang terpasang tanpa menutup dialog.

### 10.1. UX (strip di paling atas konten dialog)

Hanya bila `active.kind === "pexels"` (upload lokal → tidak tampil, sesuai permintaan). Posisi: di bawah `DialogHeader`, di atas form search.

```text
┌──────────────────────────────────────────────┐
│ Browse Pexels                           [x]  │
│ Photos provided by Pexels...                 │
├──────────────────────────────────────────────┤
│ [thumb]  Background aktif                    │  ← ★ baru
│          Photo by Matt Richmond on Pexels    │
├──────────────────────────────────────────────┤
│ [Template ▾] [search........] [🔍]           │
│ ...grid...                                   │
└──────────────────────────────────────────────┘
```

- Thumb 40×56 (`w-10 h-14 object-cover rounded-lg border`), label `Background aktif` (text-[11px] semibold), kredit 1 baris format sama seperti section (`Photo by {photographer} on Pexels`, 2 link).
- Informatif saja: tanpa tombol Ganti/Hapus (dialog ini sendiri alur gantinya; fitur hapus tidak ada di mana pun — menambahnya = scope creep).
- Badge `Aktif` di grid tetap seperti FASE 2 (komplemen: penanda di daftar + detail di atas).

### 10.2. Proposal coding + audit YAGNI

Perubahan kecil, tanpa file/hook/persist/API baru:

1. `ui/PexelsPickerDialog.tsx`: prop `activePhotoId?: number | null` diperluas menjadi `activePexels: { url: string; photo: PexelsPhotoMeta } | null` (tipe dari `types.ts`, tanpa tipe baru). Render strip kondisional ±15 baris.
2. `ui/BackgroundImageSection.tsx`: teruskan `active?.kind === "pexels" ? active : null` (1 baris berubah, hook tanpa perubahan).
3. Thumb pakai `active.url` (`large2x`) apa adanya — **tanpa** menambah field thumb ke meta/persist. Alasan: URL itu sudah di-cache browser (sedang terpasang sebagai background), jadi tidak ada request berat tambahan; menambah field = menyentuh skema `:v1` tanpa pembeli.
4. Kredit reuses pola link section (tidak ada komponen baru — mengekstrak `PhotoCredit` bersama baru layak bila dipakai di 3+ tempat; sekarang 2).

Alternatif yang ditolak:
- ❌ Field thumb di `PexelsPhotoMeta` + migrasi skema — spekulasi optimasi untuk masalah yang tidak ada (cache sudah menangani).
- ❌ Tombol aksi di strip (Ganti/Hapus/Lihat) — Ganti = dialog ini sendiri; Hapus = fitur baru; Lihat = kredit sudah berupa link.
- ❌ Strip untuk upload lokal — tidak ada kredit yang bisa ditampilkan; preview section sudah cukup.

Net effect: ±25 baris di 2 file eksisting, 0 file baru, 0 perubahan nest/barrel/API/persist.

### 10.3. Coding steps FASE 3

- [x] 1. Dialog: ganti prop `activePhotoId` → `activePexels`, render strip + kredit.
- [x] 2. Section: teruskan objek aktif (1 baris).
- [x] 3. Header dialog: judul `Browse Background`. Logo wordmark Pexels `ui/PexelsLogo.tsx` di **tombol section** (kiri teks `Browse Background`, kanan logo `h-3.5`) — koreksi penempatan 2026-09-04: awalnya di header dialog, dipindah ke tombol section sesuai screenshot. SVG dibersihkan dari class bawaan situs.
- [x] 4. Verifikasi: `typecheck` + `biome check` hijau. Visual browser belum sempat (tooling browser tidak tersedia saat implementasi — verifikasi manual saat review: strip + logo tampil, tanpa foto aktif strip hilang).
