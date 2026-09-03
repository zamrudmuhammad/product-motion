# Rencana Arsitektur & Struktur Folder Fitur Shader (Background)

Dokumen ini merinci analisis arsitektur, kepatuhan konvensi **TanStack Router**, isolasi bundle (performance & lazy loading), spesifikasi teknis shader pertama (**Fluted Glass**), serta alur data (state management).

---

## 1. Analisis Skalabilitas & Kepatuhan TanStack Router

### 1.1. Mengapa Bukan Folder Terpisah di Level Rute (`-shaders/`)?
Jika setiap fitur baru dibuatkan folder minus tersendiri di bawah rute studio (`-shaders/`, `-filters/`, `-particles/`, `-3d-models/`), maka folder `src/routes/studio/` akan menjadi tempat penumpukan fitur (*route anti-pattern*).

Konvensi TanStack Router yang benar:
- Folder rute (`src/routes/studio/`) **hanya memiliki satu gerbang privat** untuk seluruh komponen internalnya, yaitu folder **`-components/`**.
- Semua kapabilitas, modul, dan fitur editor harus bersarang rapi di dalam domain internal `-components/studio/editor/`.

### 1.2. Solusi: Arsitektur `editor/features/` (Skalabel untuk Masa Depan)
Kita menempatkan fitur shader ke dalam sarang induk fitur:  
**`src/routes/studio/-components/studio/editor/features/shaders/`**

**Keunggulan mutlak pola ini:**
1. **Zero Pollution di Level Rute**: Folder `src/routes/studio/` tetap bersih dan hanya memiliki file entry point dan folder `-components/`.
2. **Future-Proof**: Saat aplikasi berkembang dengan fitur-fitur kreatif baru (misal: *Filters / LUTs*, *Particle Effects*, *3D Materials*), setiap fitur memiliki rumah yang terstandarisasi di `editor/features/<nama-fitur>/`.
3. **Pemisahan Peran Bersih**:
   - `canvas-preview/` (Layout tengah) -> Hanya mengonsumsi layer WebGL.
   - `right-panel/` (Layout kanan) -> Hanya mengonsumsi form kontrol slider.
   - `features/shaders/` (Domain fitur) -> Mengelola engine WebGL, formula GLSL, dan definisi per-shader.
4. **Code-Splitting Otomatis**: Tetap mendukung *Dynamic Import / Lazy Loading* (`React.lazy`) sehingga bundle shader hanya di-load saat fitur diaktifkan.

---

## 2. Struktur Folder Final (Modular Feature Architecture)

```text
src/routes/studio/-components/studio/editor/
│
├── canvas-preview/                   # Layout Canvas (Tengah)
│   └── CanvasPreview.tsx             # Lazy import <ShaderBackgroundCanvas /> dari features/shaders
│
├── right-panel/                      # Layout Inspector (Kanan)
│   └── BackgroundTabs.tsx            # Memanggil <ShaderBackgroundInspector /> dari features/shaders
│
├── templates-engine/                 # Engine template grafis
├── timeline/                         # Kontrol durasi/timeline
│
└── features/                         # 🌟 SARANG SEMUA FITUR KREATIF (MODULAR)
    │
    ├── shaders/                      # [FITUR SHADERS]
    │   ├── index.ts                  # Public API barrel export
    │   ├── types.ts                  # Kontrak tipe data global & per-shader
    │   │
    │   ├── gl-engine/                # LAYER 1: PURE WEBGL RUNTIME (Zero UI)
    │   │   ├── ShaderBackgroundCanvas.tsx # Canvas WebGL React Component
    │   │   ├── WebGLPipeline.ts      # Context setup, quad buffer, program compiler
    │   │   ├── base.vert.ts          # Full-screen quad vertex shader
    │   │   └── texture-loader.ts     # Konversi Solid/Gradient/Image -> WebGL Texture
    │   │
    │   ├── ui-inspector/             # LAYER 2: FORM KONTROL INSPEKTOR
    │   │   ├── ShaderBackgroundInspector.tsx # Toggle ON/OFF + Dropdown pilihan shader
    │   │   └── DynamicShaderSettings.tsx    # Form loader otomatis sesuai shader aktif
    │   │
    │   └── registry/                 # LAYER 3: KOLEKSI SHADER (1 Folder Per Shader)
    │       ├── registry.ts           # Katalog pendaftaran shader (ID, label, defaultParams)
    │       │
    │       ├── fluted-glass/         # [SHADER #1: FLUTED GLASS]
    │       │   ├── fluted-glass.frag.ts   # GLSL fragment math (refraksi lensa & ribbed)
    │       │   ├── fluted-glass.types.ts  # Tipe parameter (size, curvature, distortion, blur)
    │       │   ├── FlutedGlassSettings.tsx# Slider UI khusus Fluted Glass
    │       │   └── index.ts               # Definisi modul & nilai default
    │       │
    │       ├── mesh-gradient/        # [SHADER #2: MASA DEPAN]
    │       │   ├── mesh-gradient.frag.ts
    │       │   ├── MeshGradientSettings.tsx
    │       │   └── index.ts
    │       │
    │       └── grain-noise/          # [SHADER #3: MASA DEPAN]
    │           └── ...
    │
    ├── filters/                      # [FITUR MASA DEPAN: LUT, Duotone, Halftone]
    │   └── ...
    │
    └── particles/                    # [FITUR MASA DEPAN: Confetti, Floating dust]
        └── ...
```

---

## 3. Spesifikasi Teknis Shader #1: Fluted Glass

### 3.1. Parameter & Kontrak Tipe Data

```typescript
export type LensMode = "curved" | "cosine" | "cylinder";

export interface FlutedGlassParams {
  lensMode: LensMode;    // Bentuk kurva pembiasan bilah kaca
  size: number;          // Jumlah/kerapatan flute (garis bilah kaca) -> rentang: 2 - 32 (default: 8)
  curvature: number;     // Kelengkungan optik bilah kaca -> rentang: 0.1 - 3.0 (default: 1.4)
  distortion: number;    // Kekuatan pembiasan / pergeseran cahaya -> rentang: 0.0 - 0.5 (default: 0.11)
  blur: number;          // Efek frosted/buram pada kaca -> rentang: 0.0 - 1.0 (default: 0)
}

export interface BackgroundShaderState {
  enabled: boolean;          // Toggle Switch ON / OFF
  activeShaderId: string;    // "fluted-glass"
  params: {
    "fluted-glass": FlutedGlassParams;
    [otherShaderId: string]: Record<string, any>;
  };
}
```

### 3.2. Matematika Fisika & GLSL Refraksi
Efek Fluted Glass menghasilkan pembiasan arsitektural realistis melalui langkah-langkah:
1. **Periodic Slicing (`size`)**:
   Layar dibagi secara horizontal menjadi bilah-bilah vertikal periodik:
   `float col = fract(uv.x * u_size);`
2. **Normal Surface Calculation (`lensMode` & `curvature`)**:
   - `cosine`: Menggunakan fungsi trigonometri gelombang halus:
     `float normalX = -sin(col * 3.14159265 - 1.57079632);`
   - `curved` / `cylinder`: Menggunakan geometri lensa silindris (Hukum Snellius):
     `float x = (col - 0.5) * 2.0;`
     `float normalX = x / sqrt(max(0.001, 1.0 - x * x * 0.5));`
3. **Displacement Texture Fetch (`distortion`)**:
   Sinar cahaya yang menembus kaca dibelokkan:
   `vec2 sampleUV = uv + vec2(normalX * u_distortion * u_curvature, 0.0);`
   `vec4 color = texture2D(u_texture, sampleUV);`
4. **Frosted Glass Blur**:
   Jika parameter `blur > 0.0`, dilakukan sampling multi-tap terarah vertikal untuk mensimulasikan kaca buram bertekstur.

---

## 4. Desain UX di Panel Background (`RightPanel`)

Tepat berada di bawah pilihan background dasar (**Solid / Gradient / Image / Deco**):

```text
┌─────────────────────────────────────────────────────────────┐
│ Background                                                  │
│ [ Solid ]  [ Gradient ]  [ Image ]  [ Deco ]                │
│                                                             │
│ (Warna Solid / Gradient Picker / Image Upload yang aktif)   │
├─────────────────────────────────────────────────────────────┤
│ 🔮 Shader Effect                             [ Toggle ON  ] │
├─────────────────────────────────────────────────────────────┤
│ Effect       [ Fluted Glass           ▼ ]                   │
│                                                             │
│ Lens Mode    [ Cosine                 ▼ ]                   │
│ Size         [ 8    ]  ──────●────────────── (2 - 32)       │
│ Curvature    [ 1.4  ]  ─────────●─────────── (0.1 - 3.0)    │
│ Distortion   [ 0.11 ]  ──●────────────────── (0.0 - 0.5)    │
│ Blur         [ 0    ]  ●──────────────────── (0.0 - 1.0)    │
└─────────────────────────────────────────────────────────────┘
```

### Aturan Perilaku:
1. **Non-Destructive Modifier**: Shader tidak menggantikan Solid/Gradient/Image/Deco, melainkan memprosesnya sebagai input tekstur. Mengganti warna dasar akan langsung merefleksikan perubahan warna di dalam pembiasan kaca.
2. **Zero Overhead saat Toggle OFF**: Jika toggle nonaktif, WebGL Canvas unmount atau stop render loop (`requestAnimationFrame` mati) sehingga penggunaan daya GPU adalah 0%.
3. **Lazy-Loaded Chunks**: Modul shader hanya diunduh oleh browser saat user pertama kali mengaktifkan tombol toggle.

---

## 5. Rencana Integrasi Canvas & High-Res Export

1. **Canvas Editor (`CanvasPreview.tsx`)**:
   Layer WebGL ditempatkan tepat di dalam frame canvas artboard di bawah layer produk/mockup.
2. **Export Resolution (PNG/PDF/4K)**:
   Saat mengekspor gambar, offscreen canvas dirender pada resolusi penuh target (misal 4K: 3840x2160) menggunakan WebGL viewport berukuran sama, memastikan garis-garis flute tetap tajam tanpa artefak pikselasi.
