# 003 — Add version keys to studio LocalStorage persistence

- **Status**: TODO
- **Commit**: 53b4cbd
- **Severity**: MEDIUM
- **Category**: Bugs & correctness
- **Rule**: react-doctor/client-localstorage-no-version
- **Estimated scope**: 1 file (`StudioPage.tsx`) + the two migration helpers in `layout-items.ts`

## Problem

`StudioPage.tsx` writes `products` and `layoutConfig` to `localStorage` with un-versioned keys. If the stored shape changes in a future release, the existing `migrateLayoutConfig` and `migrateProductBadges` helpers may crash on unexpected data, corrupting user projects. The rule `react-doctor/client-localstorage-no-version` says: *Put a version in the storage key (e.g. "myKey:v1"). If you change the data shape later, old saved data can be ignored instead of crashing the app.*

Current code in `apps/web/src/routes/studio/-components/studio/StudioPage.tsx:266-277`:

```tsx
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(products))
    } catch (e) {
      console.warn('Gagal menyimpan produk ke LocalStorage', e)
    }
  }, [products])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LAYOUT, JSON.stringify(layoutConfig))
    } catch (e) {
      console.warn('Gagal menyimpan layout config ke LocalStorage', e)
    }
  }, [layoutConfig])
```

The constants are defined earlier in the same file:

```tsx
const STORAGE_KEY_PRODUCTS = 'product_show_studio_products'
const STORAGE_KEY_LAYOUT = 'product_show_studio_layout'
const STORAGE_KEY_PREVIEW_FPS = 'product_show_studio_preview_fps'
```

The helpers are in `apps/web/src/routes/studio/-components/studio/editor/templates-engine/layout-items.ts`:

```tsx
export function migrateLayoutConfig(layout: TemplateElementLayout): TemplateElementLayout
export function migrateProductBadges(products: ProductItemData[], layoutClipart?: string): ProductItemData[]
```

## Target

Add a `version` field to the persisted JSON payload, not only the key suffix. On write, store `{ version, data }`. On read, if the top-level `version` does not match the current version, drop the saved data and use the initial value. The helpers should still be called on any loaded data so a future migration can act on a known shape.

Use version `1` for this initial schema.

`StudioPage.tsx` constants and helpers:

```tsx
const STORAGE_VERSION = 1
const STORAGE_KEY_PRODUCTS = 'product_show_studio_products'
const STORAGE_KEY_LAYOUT = 'product_show_studio_layout'
const STORAGE_KEY_PREVIEW_FPS = 'product_show_studio_preview_fps'

type Stored<T> = { version: number; data: T }

function serialize<T>(data: T): string {
  return JSON.stringify({ version: STORAGE_VERSION, data })
}

function parseStored<T>(raw: string | null): { data?: T; error?: string } {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as Stored<T>
    if (parsed.version !== STORAGE_VERSION) {
      return { error: `Storage version mismatch: ${parsed.version}` }
    }
    return { data: parsed.data }
  } catch {
    return { error: 'Corrupt storage' }
  }
}
```

`StudioPage.tsx` write effects become:

```tsx
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PRODUCTS, serialize(products))
    } catch (e) {
      console.warn('Gagal menyimpan produk ke LocalStorage', e)
    }
  }, [products])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LAYOUT, serialize(layoutConfig))
    } catch (e) {
      console.warn('Gagal menyimpan layout config ke LocalStorage', e)
    }
  }, [layoutConfig])
```

`StudioPage.tsx` hydration effect becomes:

```tsx
  useEffect(() => {
    try {
      const productsRaw = parseStored<ProductItemData[]>(localStorage.getItem(STORAGE_KEY_PRODUCTS))
      if (productsRaw.data) {
        let clipart: string | undefined
        try {
          clipart = parseStored<TemplateElementLayout>(
            localStorage.getItem(STORAGE_KEY_LAYOUT),
          ).data?.clipartBadge
        } catch {
          clipart = undefined
        }
        setProducts(migrateProductBadges(productsRaw.data, clipart))
      } else if (productsRaw.error) {
        console.warn('Gagal memuat produk dari LocalStorage:', productsRaw.error)
      }

      const layoutRaw = parseStored<TemplateElementLayout>(localStorage.getItem(STORAGE_KEY_LAYOUT))
      if (layoutRaw.data) {
        setLayoutConfig(migrateLayoutConfig(layoutRaw.data))
      } else if (layoutRaw.error) {
        console.warn('Gagal memuat layout dari LocalStorage:', layoutRaw.error)
      }
    } catch {
      // ignore corrupt storage
    }
  }, [])
```

`readPreviewFps()` should also read the versioned wrapper. Because FPS is a simple string, the simplest safe approach is to keep a separate un-versioned read as a fallback so existing users are not reset, but the write must use `serialize`. To satisfy the rule cleanly, also wrap the FPS value and read it with `parseStored`. If a legacy plain value exists, fall back to the default.

```tsx
function readPreviewFps(): PreviewFps {
  if (typeof window === 'undefined') return 60
  try {
    const saved = parseStored<number>(localStorage.getItem(STORAGE_KEY_PREVIEW_FPS)).data
    return saved === 30 ? 30 : 60
  } catch {
    return 60
  }
}
```

`PreviewFps` is already typed as a number, and the `useState` call becomes:

```tsx
const [previewFps, setPreviewFps] = useState<PreviewFps>(readPreviewFps)
```

Write effect for preview FPS becomes:

```tsx
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PREVIEW_FPS, serialize(previewFps))
    } catch (e) {
      console.warn('Gagal menyimpan preview FPS ke LocalStorage', e)
    }
  }, [previewFps])
```

## Repo conventions to follow

- Keep the existing Bahasa Indonesia warning strings; only update the persistence format.
- Keep the existing `try/catch` around every `localStorage` access.
- Place helper functions (`serialize`, `parseStored`) in the same module scope, above `StudioPage`.
- Use the existing migration helpers `migrateLayoutConfig` and `migrateProductBadges` on the extracted `data`.

## Steps

1. Open `apps/web/src/routes/studio/-components/studio/StudioPage.tsx`.
2. Add `const STORAGE_VERSION = 1` next to the existing storage key constants.
3. Add the `Stored<T>`, `serialize`, and `parseStored` helpers in module scope.
4. Update `readPreviewFps` to use `parseStored` and fall back to `60`.
5. Update the hydration `useEffect` at line 164 to read versioned products and layout, then run the migrations.
6. Update the three `localStorage.setItem` calls to use `serialize(...)`.
7. Run `npx react-doctor@latest --scope changed`. The `client-localstorage-no-version` diagnostics for `StudioPage.tsx:268` and `:277` must disappear and the score must not regress.
8. Run the repo's lint and typecheck commands.

## Boundaries

- Do NOT remove the existing migrations.
- Do NOT change the public shape of `products` or `layoutConfig` in React state.
- Do NOT change the initial values (`INITIAL_PRODUCTS`, `INITIAL_LAYOUT_CONFIG`).
- Do NOT bump `STORAGE_VERSION` unless you also update `parseStored` logic.
- STOP if the stored payload already contains a `version` field and the rule is a false positive.

## Verification

- **Mechanical**: `npx react-doctor@latest --scope changed` clears `react-doctor/client-localstorage-no-version` and the score does not drop.
- **Mechanical**: `pnpm biome check` and `pnpm tsc --noEmit` pass.
- **Behavior check**: Refresh `/studio` after making a change. The products, layout, and preview FPS settings must survive a page reload. On a fresh browser, the studio loads the initial defaults.
- **Done when**: the rule diagnostic is gone, lint/types pass, and persistence across reload is unchanged.
