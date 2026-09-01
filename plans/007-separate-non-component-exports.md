# 007 — Move non-component exports out of hot component files

- **Status**: TODO
- **Commit**: 53b4cbd
- **Severity**: MEDIUM
- **Category**: Maintainability & architecture
- **Rule**: react-doctor/only-export-components
- **Estimated scope**: 4 files, plus 3 new utility files

## Problem

Several hot `.tsx` files export both React components and non-component values (constants, utility functions, types). React Fast Refresh cannot preserve component state across reloads for these modules, so every edit during development forces a full reload of the editor. The rule `react-doctor/only-export-components` is clear: *Split the module so the component file exports only components (and constants/hooks if your toolchain allows them): move utility functions, enums, objects, and `createContext(...)` calls into a sibling non-component file and re-import them.*

`apps/web/src/routes/studio/-components/studio/editor/TimelinePanel.tsx:49,54,56`:

```tsx
export const PREVIEW_FPS_OPTIONS = [60, 30] as const
export type PreviewFps = (typeof PREVIEW_FPS_OPTIONS)[number]

export const MIN_DURATION_SEC = 6
export const MAX_DURATION_SEC = 60
export const DURATION_PRESETS_SEC = [6, 10, 15, 20, 30, 60] as const

export function clampDurationSec(value: number): number { ... }
```

`apps/web/src/routes/studio/-components/studio/editor/LayoutOrganizer.tsx:23,54,68,95`:

```tsx
export function zoneElementAtPoint(...) { ... }
export function snapshotLayoutRows(...) { ... }
export function animateLayoutFlip(...) { ... }
export const LAYOUT_ZONES: { id: CanvasZone; label: string }[] = [ ... ]
export function LayoutOrganizer(...) { ... }
export function LayoutRowEditor(...) { ... }
```

`apps/web/src/routes/studio/-components/studio/editor/copy/CanvasItemFrame.tsx:25`:

The diagnostic at 25 suggests a non-component export co-located with `CanvasItemFrame`. Read the file and move the non-component export(s) to a sibling.

`packages/ui/src/components/button.tsx:67`:

```tsx
export { Button, buttonVariants }
```

`buttonVariants` is the CVA variant helper. It is not a React component and must move out.

## Target

For each affected file, split non-component exports into a sibling `.ts` or `.tsx` file and re-import them in the original. The original file should export only React components.

### TimelinePanel.tsx

Create `apps/web/src/routes/studio/-components/studio/editor/timeline-constants.ts` with:

```ts
export const PREVIEW_FPS_OPTIONS = [60, 30] as const
export type PreviewFps = (typeof PREVIEW_FPS_OPTIONS)[number]

export const MIN_DURATION_SEC = 6
export const MAX_DURATION_SEC = 60
export const DURATION_PRESETS_SEC = [6, 10, 15, 20, 30, 60] as const

export function clampDurationSec(value: number): number {
  if (!Number.isFinite(value)) return MIN_DURATION_SEC
  return Math.min(MAX_DURATION_SEC, Math.max(MIN_DURATION_SEC, Math.round(value)))
}
```

In `TimelinePanel.tsx`:

```tsx
import {
  PREVIEW_FPS_OPTIONS,
  MIN_DURATION_SEC,
  MAX_DURATION_SEC,
  DURATION_PRESETS_SEC,
  clampDurationSec,
  type PreviewFps,
} from './timeline-constants'
```

Remove the local definitions and `export` keywords.

### LayoutOrganizer.tsx

Keep the two components in the same file. Move the helper values and functions to `apps/web/src/routes/studio/-components/studio/editor/layout-helpers.ts`:

```ts
export const LAYOUT_ZONES: { id: CanvasZone; label: string }[] = [ ... ]

export function zoneElementAtPoint(...) { ... }
export function snapshotLayoutRows(...) { ... }
export function animateLayoutFlip(...) { ... }
```

In `LayoutOrganizer.tsx`:

```tsx
import { LAYOUT_ZONES, zoneElementAtPoint, snapshotLayoutRows, animateLayoutFlip } from './layout-helpers'
```

Remove the `export` keyword from those local definitions.

### CanvasItemFrame.tsx

Read the file. If the non-component export is a small helper like `configKind`, move it to `canvas-item-helpers.ts` and re-import it. Keep the `CanvasItemFrame` component in the file.

### packages/ui/src/components/button.tsx

Move `buttonVariants` to `packages/ui/src/lib/button-variants.ts`. `button.tsx` should import it and only export `Button`.

```ts
// packages/ui/src/lib/button-variants.ts
import { cva } from 'class-variance-authority'

export const buttonVariants = cva(...)
```

```tsx
// packages/ui/src/components/button.tsx
import { buttonVariants } from '../lib/button-variants'

export { Button }
```

If other files import `buttonVariants` from `@product-show/ui/components/button`, update them to import from `@product-show/ui/lib/button-variants`.

## Repo conventions to follow

- Keep the same variable/function names and types.
- Preserve the `radix-nova` preset for any new UI files.
- Do not change the public exports of `@product-show/ui` without adding the new export to `packages/ui/package.json`.
- Keep internal helpers co-located with their consumers.

## Steps

1. Open `TimelinePanel.tsx`. Create `timeline-constants.ts` with the constants and `clampDurationSec`. Update `TimelinePanel.tsx` imports. Update other files that import these from `TimelinePanel` to import from `timeline-constants.ts`.
2. Open `LayoutOrganizer.tsx`. Create `layout-helpers.ts` with `LAYOUT_ZONES` and the three helpers. Update `LayoutOrganizer.tsx` imports and remove `export` from the helper definitions.
3. Open `CanvasItemFrame.tsx`. Identify the non-component export. Move it to `canvas-item-helpers.ts` and re-import.
4. Open `packages/ui/src/components/button.tsx`. Move `buttonVariants` to `packages/ui/src/lib/button-variants.ts`. Update `button.tsx` and any internal consumers.
5. Run `npx react-doctor@latest --scope changed`. The `only-export-components` diagnostics must disappear and the score must not regress.
6. Run `pnpm biome check` and `pnpm tsc --noEmit` for `apps/web` and `packages/ui`.

## Boundaries

- Do NOT change the behavior or signature of any helper.
- Do NOT create barrel files for the new helper modules.
- Do NOT change public component props or UI behavior.
- STOP if a file is conventionally exempt from `only-export-components` (e.g., `index.ts` or `types.ts`).

## Verification

- **Mechanical**: `npx react-doctor@latest --scope changed` clears `react-doctor/only-export-components` and the score does not drop.
- **Mechanical**: `pnpm biome check` and `pnpm tsc --noEmit` pass.
- **Behavior check**: In `/studio`, Fast Refresh should preserve state when editing the affected component files during dev.
- **Done when**: the rule diagnostic is gone, the build passes, and the editor still behaves normally.
