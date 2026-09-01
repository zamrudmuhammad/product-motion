# 001 — Move ref writes out of render in the studio hot path

- **Status**: TODO
- **Commit**: 53b4cbd
- **Severity**: HIGH
- **Category**: Bugs & correctness
- **Rule**: react-doctor/no-ref-current-in-render
- **Estimated scope**: 4 files, ~15 small edits

## Problem

React 19 will not tolerate side effects during render. In the hottest studio components the code mirrors state and callbacks into refs by assigning `.current` directly in the render body, so event handlers can read the latest value without dependency arrays. This is exactly the pattern `react-doctor/no-ref-current-in-render` flags as an error:

`apps/web/src/routes/studio/-components/studio/StudioPage.tsx:205`

```tsx
  snapRef.current = {
    products,
    layoutConfig,
    backgroundStyle,
    activeTemplateId,
  }
```

`apps/web/src/routes/studio/-components/studio/StudioPage.tsx:356-358`

```tsx
  undoRef.current = undo
  redoRef.current = redo
  displayTabRef.current = displayTab
```

`apps/web/src/routes/studio/-components/studio/editor/TimelinePanel.tsx:223-226,240`

```tsx
  panelHeightRef.current = panelHeight
  durationSecRef.current = durationSec
  productsRef.current = products
  onReplaceProductsRef.current = onReplaceProducts

  if (!draggedLayoutItemRef.current) layoutConfigRef.current = layoutConfig
```

`apps/web/src/routes/studio/-components/studio/editor/RightPanel.tsx:224`

```tsx
  onCssChangeRef.current = onCssChange
```

`apps/web/src/routes/studio/-components/studio/editor/templates-engine/catalog/ShuffleOneTemplate.tsx:424`

```tsx
  layoutRef.current = liveRef.current ?? layout
```

The ref reads in event handlers are fine; the render-phase writes must move to an effect.

## Target

For each render-phase `.current =` assignment, replace it with a `useEffect` that writes the same value and lists the value(s) it depends on. This is the canonical `react-doctor/no-ref-current-in-render` fix: *Move ref writes into an event handler or effect. Render must stay pure because React can replay or discard it. The predictable null-guarded lazy initialization pattern remains supported.*

`StudioPage.tsx` — replace the inline assignments at 205 and 356-358 with:

```tsx
  useEffect(() => {
    snapRef.current = { products, layoutConfig, backgroundStyle, activeTemplateId }
  }, [products, layoutConfig, backgroundStyle, activeTemplateId])

  useEffect(() => {
    undoRef.current = undo
    redoRef.current = redo
    displayTabRef.current = displayTab
  }, [undo, redo, displayTab])
```

`TimelinePanel.tsx` — replace the inline assignments at 223-226 and 240 with:

```tsx
  useEffect(() => {
    panelHeightRef.current = panelHeight
  }, [panelHeight])

  useEffect(() => {
    durationSecRef.current = durationSec
  }, [durationSec])

  useEffect(() => {
    productsRef.current = products
  }, [products])

  useEffect(() => {
    onReplaceProductsRef.current = onReplaceProducts
  }, [onReplaceProducts])

  useEffect(() => {
    if (!draggedLayoutItem) layoutConfigRef.current = layoutConfig
  }, [draggedLayoutItem, layoutConfig])
```

`RightPanel.tsx` — replace the inline assignment at 224 with:

```tsx
  useEffect(() => {
    onCssChangeRef.current = onCssChange
  }, [onCssChange])
```

`ShuffleOneTemplate.tsx` — replace the inline assignment at 424 with:

```tsx
  useEffect(() => {
    layoutRef.current = liveLayout ?? layout
  }, [liveLayout, layout])
```

The initial `useRef(...)` calls stay where they are. The conditional guard in `TimelinePanel` and the fallback in `ShuffleOneTemplate` must be preserved inside the effect body.

## Repo conventions to follow

- Keep `import { useEffect, useRef, useState } from 'react'` style; `useEffect` is already imported in all four files.
- Preserve existing variable names and import ordering.
- Keep the same `useRef` initializers; do not merge the new effects with unrelated effects.
- Imitate the existing SSR-safe guard pattern (`typeof window !== 'undefined'` and `try/catch` around `localStorage`) when present, although this change does not touch localStorage.

## Steps

1. Open `apps/web/src/routes/studio/-components/studio/StudioPage.tsx`.
2. Remove the inline `snapRef.current = { ... }` block at line 205. Add the `useEffect` shown above immediately after the `snapRef` declaration.
3. Remove the inline `undoRef.current = ...`, `redoRef.current = ...`, `displayTabRef.current = ...` at lines 356-358. Add the second `useEffect` immediately after the three `useRef` declarations for those refs.
4. Open `apps/web/src/routes/studio/-components/studio/editor/TimelinePanel.tsx`.
5. Remove the four inline assignments at lines 223-226. Add four separate `useEffect` blocks after the corresponding `useRef` declarations.
6. Remove the conditional `if (!draggedLayoutItemRef.current) layoutConfigRef.current = layoutConfig` at line 240. Add the `useEffect` with dependencies `[draggedLayoutItem, layoutConfig]` after the `layoutConfigRef` declaration. Note: the condition uses the `draggedLayoutItem` state value, not the ref, because the event handlers keep the ref in sync.
7. Open `apps/web/src/routes/studio/-components/studio/editor/RightPanel.tsx`.
8. Remove the inline `onCssChangeRef.current = onCssChange` at line 224. Add the `useEffect` after the `onCssChangeRef` declaration.
9. Open `apps/web/src/routes/studio/-components/studio/editor/templates-engine/catalog/ShuffleOneTemplate.tsx`.
10. Remove the inline `layoutRef.current = liveRef.current ?? layout` at line 424. Add the `useEffect` after the `layoutRef` declaration, using the existing `liveLayout` state as the source of truth instead of the `liveRef` ref so the effect has a stable dependency.
11. Run `npx react-doctor@latest --scope changed` in the worktree. The `no-ref-current-in-render` diagnostics for these four files must disappear and the score must not regress.
12. Run `pnpm biome check` and `pnpm tsc --noEmit` in `apps/web` if available, or the repo's lint/typecheck command.

## Boundaries

- Do NOT change any ref reads in event handlers or effects.
- Do NOT replace refs with `useMemo` or other state.
- Do NOT introduce new dependencies beyond `useEffect`.
- Do NOT touch the public props or behavior of these components.
- STOP if the ref write is not one of the locations listed above; report any new occurrences instead of assuming the same pattern.

## Verification

- **Mechanical**: `npx react-doctor@latest --scope changed` clears `react-doctor/no-ref-current-in-render` from `StudioPage.tsx`, `TimelinePanel.tsx`, `RightPanel.tsx`, and `ShuffleOneTemplate.tsx`, and the score does not drop.
- **Mechanical**: `pnpm run check` (or `pnpm biome check` and `pnpm tsc --noEmit`) passes with no new errors.
- **Behavior check**: Open `/studio`, drag a layout item on the timeline, click Undo/Redo, drag a stop in the RightPanel gradient editor, and drag a card in the `ShuffleOneTemplate` canvas. All interactions must behave identically to the original.
- **Done when**: the rule diagnostic is gone, the score is not lower, and the manual interaction check passes.
