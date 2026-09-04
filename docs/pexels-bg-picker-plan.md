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
