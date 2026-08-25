# PRD: Arsitektur Aplikasi — TanStack Start di Cloudflare Workers

**Status:** Confirmed
**Tanggal:** 2026-08-25
**Sumber keputusan:** Sesi chat lain (ContextSwitchAI export, 2026-08-25), Turn 6–8; dikonfirmasi ulang pada sesi ini setelah pembahasan alternatif hosting.

## 1. Latar Belakang

Produk yang sedang dibangun adalah aplikasi web-based untuk "product show" (showcase animasi/motion produk, sejenis similar product-video tools tapi untuk kebutuhan menampilkan produk). Rencana awal (Turn 6) adalah langsung membangun arsitektur **Vertical Microfrontends (VMFE)** di Cloudflare Workers dengan 4 app terpisah (`home`, `account`, `studio`, `blog`) yang di-router lewat satu entry Worker menggunakan Auxiliary Workers.

Setelah riset lebih lanjut (Turn 8), rencana ini dikoreksi karena tiga temuan penting:

1. **Tidak ada dukungan resmi** — Template VMFE resmi Cloudflare (dan PR terkait) hanya mendukung Astro, React, Remix, dan Next.js. TanStack Start tidak termasuk. Yang didukung resmi hanyalah "TanStack Start di atas satu Worker" + service bindings antar-Worker — bukan pola router/HTMLRewriter penuh ala VMFE.
2. **Risiko biaya tak terduga** — Pola Router Worker membuat setiap request, termasuk static asset (gambar, CSS, JS) yang biasanya gratis lewat Workers Static Assets, ikut lewat Worker yang bisa billable per-invocation.
3. **Ditujukan untuk skala tim besar** — Konsensus komunitas (dikutip dari InfoQ): VMFE didesain untuk organisasi 15+ developer dengan tim-tim yang saling bentrok deploy di satu monolith. Untuk tim kecil/solo, overhead arsitekturnya tidak sepadan.

## 2. Keputusan

Tidak membangun VMFE penuh di awal. Sebagai gantinya:

- **Mulai dengan satu aplikasi TanStack Start** (bukan 4 app terpisah), dijalankan di atas satu Cloudflare Worker.
- Gunakan **Turborepo** untuk organisasi kode meski baru satu app, agar terbiasa dengan struktur monorepo sejak awal.
- Manfaatkan **route-based code-splitting otomatis** dari TanStack Router — ini sudah menyelesaikan masalah utama (homepage tidak perlu ikut memuat kode berat dari studio) tanpa perlu router Worker terpisah dan tanpa risiko biaya per-request yang tidak terduga.
- Susun struktur route dengan rapi per-domain fungsi (`routes/studio`, `routes/account`, `routes/blog`, dst.) supaya siap "diangkat" jadi app terpisah nanti tanpa menulis ulang dari nol.
- Gunakan **service bindings** untuk komunikasi ke `auth-api` (Worker terpisah + D1) sejak awal — ini didukung resmi oleh TanStack Start di Cloudflare Workers dan tidak punya downside, jadi tidak perlu ditunda.

## 3. Struktur Proyek (Fase Awal)

```text
product-show/
├── apps/
│   └── web/
│       ├── app/
│       │   ├── routes/
│       │   │   ├── __root.tsx              # root layout, HANYA import yang ringan (shared ke semua route)
│       │   │   ├── index.tsx               # homepage "/"
│       │   │   ├── studio/
│       │   │   │   ├── route.tsx           # layout /studio (kalau ada nested routes)
│       │   │   │   ├── index.tsx           # "/studio"
│       │   │   │   └── $projectId.tsx      # "/studio/:projectId"
│       │   │   ├── account/
│       │   │   │   ├── route.tsx
│       │   │   │   ├── index.tsx
│       │   │   │   └── settings.tsx
│       │   │   └── blog/
│       │   │       ├── index.tsx
│       │   │       └── $slug.tsx
│       │   ├── components/                 # komponen spesifik app ini (bukan shared)
│       │   ├── lib/
│       │   │   └── auth.ts                 # panggil auth-client via service binding
│       │   ├── styles/
│       │   │   └── globals.css
│       │   ├── router.tsx                  # setup TanStack Router instance
│       │   ├── client.tsx                  # entry client
│       │   └── ssr.tsx                     # entry server (Cloudflare Worker handler)
│       ├── public/
│       ├── vite.config.ts
│       ├── wrangler.jsonc                  # binding ke auth-api, D1, env vars
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   ├── ui/
│   │   ├── src/
│   │   │   ├── components/                 # Button, Card, dll — dipakai lintas route
│   │   │   └── styles/
│   │   │       └── tailwind.config.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── auth-client/
│       ├── src/
│       │   └── index.ts                    # helper fetch ke auth-api via binding
│       ├── package.json
│       └── tsconfig.json
│
├── workers/
│   └── auth-api/
│       ├── src/
│       │   ├── index.ts                    # entry Worker
│       │   ├── routes/
│       │   │   └── verify-session.ts
│       │   └── db/
│       │       └── schema.ts               # skema D1
│       ├── wrangler.jsonc
│       ├── package.json
│       └── tsconfig.json
│
├── PRD/
│   └── architecture-cloudflare-tanstack.md
├── package.json                            # root, workspaces config
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.json                           # base tsconfig, di-extend tiap package
```

Catatan penting per-bagian struktur:

- **`app/routes/studio/`, `account/`, `blog/`** dipisah rapi per-domain — ini yang bikin migrasi ke VMFE nanti (§5) gampang: tinggal pindahkan folder ini jadi `apps/studio`, `apps/account`, dst.
- **`__root.tsx`** adalah titik rawan — kalau tidak sengaja import library berat di sini (misal library animasi), code-splitting per-route jadi percuma karena ikut ke-load di homepage juga.
- **`packages/auth-client`** memisahkan logic pemanggilan `auth-api` supaya `apps/web` tidak langsung tahu detail service binding — kalau nanti ada app baru hasil split VMFE, tinggal reuse package ini.
- **`workers/auth-api`** sengaja di luar `apps/` karena ini bukan frontend app, melainkan Worker backend terpisah dengan D1 binding sendiri.

## 4. Kriteria Sukses / Non-Fungsional

- Homepage tidak ikut memuat bundle JS dari fitur studio (tervalidasi lewat code-splitting per-route).
- Static asset tetap diserve gratis/unlimited lewat Cloudflare Workers Static Assets (tidak lewat Router Worker billable).
- Autentikasi terpusat di `auth-api`, diakses lewat service binding (bukan HTTP publik) dari `apps/web`.
- Tidak ada dependensi ke fitur yang belum tersedia di TanStack Start di Cloudflare (mis. `vercel/og` untuk OG image dinamis — perlu workaround seperti `workers-og` jika dibutuhkan nanti).

## 5. Migrasi ke Vertical Microfrontends (Masa Depan, Belum Dikerjakan)

VMFE penuh baru dipertimbangkan jika salah satu kondisi berikut terpenuhi:

- Tim developer sudah lebih dari 1–2 orang dan sering bentrok saat deploy di monolith yang sama, **atau**
- Volume trafik/kompleksitas fitur studio sudah menuntut siklus rilis yang benar-benar independen dari homepage,

**dan** pada saat itu ekosistem dukungan TanStack Start + VMFE di Cloudflare sudah lebih matang (per Januari–Februari 2026 masih sangat baru, minim preseden).

Karena struktur route sejak awal sudah dipisah per-domain fungsi, migrasi nanti berupa "mengangkat" folder route jadi app baru (`apps/studio`, `apps/account`, `apps/blog`), lalu menambahkan Auxiliary Workers config di app `home` sebagai entry Worker/router — bukan penulisan ulang dari nol.

## 6. Trade-off yang Diterima

- Local development untuk fase awal lebih sederhana (satu `wrangler dev`), tapi saat migrasi ke VMFE nanti, kompleksitas dev lokal meningkat (perlu beberapa `wrangler dev` sekaligus).
- Belum ada referensi/tutorial siap pakai untuk kombinasi TanStack Start + VMFE — jika migrasi dilakukan sebelum ekosistem matang, harus siap trial-and-error dan membaca source code Cloudflare Vite plugin langsung.

## 7. Item Belum Diputuskan (Di Luar Cakupan PRD Ini)

- Nama brand aplikasi — masih dalam eksplorasi (shortlist terakhir: Zesk, Prowl, Glim, Nudge, Ono), belum final. Lihat sumber chat asli untuk konteks lengkap.
- Cakupan fitur produk "product show" itu sendiri (fitur studio seperti editor animasi, format ekspor, dll.) belum dibahas rinci di sesi sumber — perlu PRD produk terpisah.

## 8. Alternatif Hosting yang Dipertimbangkan dan Ditolak (Fase Awal)

Sebelum keputusan ini dikonfirmasi ulang, dua alternatif dibahas dan ditolak untuk fase awal:

- **Dokploy (self-hosted di VPS)** — menghindari model biaya per-request Cloudflare Workers karena routing dilakukan via Traefik dengan biaya flat, bukan per-invocation. Ditolak untuk sekarang karena PRD ini memang sudah memutuskan untuk *tidak* menjalankan VMFE di fase awal, jadi masalah biaya per-request akibat Router Worker belum relevan. Tetap dicatat sebagai opsi migrasi valid kalau nanti VMFE benar-benar dibutuhkan (lihat §5) dan biaya per-request di Cloudflare jadi masalah nyata.
- **Hostinger paket Unlimited (shared/cloud hosting)** — mendukung satu Node.js app lewat hPanel, tapi tidak punya akses root/Docker sehingga tidak bisa menjalankan reverse-proxy custom yang dibutuhkan pola VMFE, dan tidak kompatibel dengan fitur spesifik Cloudflare (D1, service bindings, Auxiliary Workers) yang dipakai PRD ini. Ditolak karena keputusan tetap menggunakan Cloudflare Workers.

Kesimpulan: tetap di Cloudflare Workers, tidak menjalankan VMFE dulu, sesuai §2. Migrasi ke VPS+Dokploy hanya dipertimbangkan kembali jika kondisi di §5 terpenuhi dan biaya per-request Cloudflare Workers pada saat itu terbukti jadi masalah signifikan.

## 9. Status Implementasi (Fase Awal)

Scaffold awal sudah dijalankan pada 2026-08-25:

- Root monorepo (`pnpm-workspace.yaml`, `turbo.json`) sudah dibuat.
- `apps/web` di-scaffold via `@tanstack/cli create` dengan `--deployment cloudflare`, sudah termasuk `wrangler.jsonc` dan `@cloudflare/vite-plugin`. Route `studio/`, `account/`, `blog/` sudah ditambahkan sebagai placeholder mengikuti struktur di §3.
- `workers/auth-api` sudah di-setup dengan binding **D1** (`wrangler.jsonc`, skema tabel `users`/`sessions`, endpoint `/verify-session`). **Catatan:** `database_id` di `workers/auth-api/wrangler.jsonc` masih placeholder — perlu dijalankan `wrangler d1 create auth-db` lalu isi ID aslinya sebelum deploy.
- Service binding `AUTH_API` sudah ditambahkan di `apps/web/wrangler.jsonc`, memanggil `auth-api` lewat `packages/auth-client`.
- `packages/ui` sudah di-setup manual (bukan lewat `shadcn init --monorepo` — CLI preset kustom `bqoK` tidak bisa jalan non-interaktif di lingkungan ini, macet di preflight check). Konfigurasi manual mereplikasi hasil yang sama: style **New York**, base color **neutral**, base **radix** (`@radix-ui/react-slot`), pointer cursor aktif di semua button, `components.json` di `apps/web` mengarah ke alias `@product-show/ui/*`. Komponen pertama (`Button`) sudah dibuat dan diverifikasi render dengan benar di `http://localhost:3002` (dev server jalan lewat `@cloudflare/vite-plugin`).
- **Penting untuk Tailwind v4 + monorepo:** karena `packages/ui` berada di luar root `apps/web`, class Tailwind di dalamnya tidak ter-scan otomatis. Sudah ditambahkan `@source "../../../packages/ui/src";` di `apps/web/src/styles.css` — pola ini wajib diikuti untuk setiap package baru yang menyumbang class Tailwind di masa depan.
- Build script `esbuild`, `workerd` perlu di-approve manual (`pnpm-workspace.yaml` → `onlyBuiltDependencies`) karena pnpm memblokir script native by default.

Belum dikerjakan: menjalankan `wrangler d1 create auth-db` yang sebenarnya (butuh akun Cloudflare), deploy pertama ke Cloudflare, dan menambah komponen shadcn lain selain `Button`.

## 10. Referensi

- Chat sumber: `Claude_Brand_name_untuk_aplikasi_web_2026-08-25_13-12-29.md` (diekspor via ContextSwitchAI)
- TanStack Start - Cloudflare Workers docs
- Cloudflare — TanStack Partner (Auxiliary Workers changelog)
- Microfrontends framework guide - Cloudflare Workers docs
- "The Practical Case for TanStack Start on Cloudflare Workers" — Tightknit
- cloudflare vmfe template - InfoQ
