# 008 — Classify and document remaining React Doctor warnings

- **Status**: DONE (classification)
- **Commit**: `53b4cbd` audit baseline; improvements applied in `improve-react-fixes`
- **Severity**: LOW
- **Category**: Maintainability / verification hygiene
- **Rule**: multiple (see below)
- **Estimated scope**: documentation only; no code changes required

## Current state

React Doctor `0.9.12` now reports for `apps/web`:

```text
errorCount: 0
warningCount: 4
affectedFileCount: 4
totalDiagnosticCount: 4
ok: true
```

This is down from 23 warnings in the original audit baseline.

## Remaining warnings

### 1. `deslop/unused-dependency` — `radix-ui` in `apps/web/package.json`

- **Location**: `apps/web/package.json`
- **Severity**: LOW
- **Classification**: false positive / intentionally retained
- **Why it is safe**: `packages/ui` depends on `radix-ui`, but `apps/web/package.json` also declares it so Vite can resolve the package from the app root. `apps/web/AGENTS.md` explicitly instructs:
  > When `packages/ui` adds a dependency that is used inside shared components (e.g. `radix-ui`), also add it to `apps/web/package.json` so Vite can resolve it from the app root.
- **Recommended action**: Keep the dependency. If `packages/ui` stops using `radix-ui` or the Vite resolution behavior changes, reassess.

### 2. `react-doctor/rendering-svg-precision` — `BrandLogo.tsx`

- **Location**: `apps/web/src/components/BrandLogo.tsx:16`
- **Severity**: LOW
- **Classification**: test noise / low user impact
- **Why it is low priority**: The SVG path precision is slightly higher than necessary, adding a few bytes to the markup. It does not affect runtime correctness, accessibility, or React render behavior.
- **Recommended action**: Optional. Can be addressed by rounding `d` attribute decimals to 1–2 places when the logo is next edited. Not worth a dedicated change.

### 3. `react-doctor/no-adjust-state-on-prop-change` — `RightPanel.tsx`

- **Location**: `apps/web/src/routes/studio/-components/studio/editor/RightPanel.tsx:94`
- **Severity**: LOW
- **Classification**: acceptable UX pattern
- **Why it is retained**: The effect resets `activeTab` to `"properties"` whenever an item is selected. This is intentional: the panel should switch to the properties tab when the user picks a layout item. Deriving `activeTab` directly would not work because the user can still manually switch tabs. Resetting via a `key` would destroy scroll state and popover state inside the panel.
- **Recommended action**: Leave as-is. If React introduces a cleaner reset pattern, reassess.

### 4. `deslop/unused-file` — `studioStore.ts`

- **Location**: `apps/web/src/stores/studioStore.ts`
- **Severity**: LOW
- **Classification**: potential legacy / safe to remove if confirmed
- **Why it is low priority**: The file is not imported by any entry point. It appears to be a leftover from an earlier state-management approach. However, it may still be referenced in a sibling branch, a test, or a planned feature.
- **Recommended action**: Verify no other branch or test imports `~/stores/studioStore` or `@/stores/studioStore`. If confirmed unused, delete the file and the `src/stores` directory if it becomes empty.

## Verification

- `npx tsc --noEmit` passes.
- `pnpm biome check` passes.
- `pnpm biome lint` passes.
- `pnpm turbo run lint` passes.
- `pnpm turbo run build` passes.
- `npx react-doctor@latest --json -y --no-telemetry --project apps/web` returns `ok: true` with 4 warnings documented above.

## Done when

- Each remaining warning is classified with a recommended action.
- No warning is changed purely to satisfy the linter unless the classification calls for a fix.
- The 4-warning count is accepted as the current baseline.
