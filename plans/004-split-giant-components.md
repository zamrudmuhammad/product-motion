# 004 — Split giant studio components

- **Status**: TODO
- **Commit**: 53b4cbd
- **Severity**: MEDIUM
- **Category**: Maintainability & architecture
- **Rule**: react-doctor/no-giant-component
- **Estimated scope**: 4 files, 7-10 new files

## Problem

React Doctor flagged four components as too large:

| File | Line | Component | Current size |
|---|---|---|---|
| `apps/web/src/routes/studio/-components/studio/StudioPage.tsx` | 151 | `StudioPage` | 531 lines |
| `apps/web/src/routes/studio/-components/studio/editor/RightPanel.tsx` | 207 | `CustomGradientEditor` (and overall RightPanel) | 999 lines |
| `apps/web/src/routes/studio/-components/studio/editor/TimelinePanel.tsx` | 179 | `TimelinePanel` | 1021 lines |
| `apps/web/src/routes/studio/-components/studio/projects/ProjectsView.tsx` | 32 | `ProjectsView` | 409 lines |

The goal is not to re-architect, but to move clear, independent sections into separate files so each module is easier to read, test, and Fast-Refresh during development.

## Target

### 1. `RightPanel.tsx`

The largest isolated section is `CustomGradientEditor` (lines 207-426). Extract it to a new file.

Create `apps/web/src/routes/studio/-components/studio/editor/right-panel/CustomGradientEditor.tsx`:
- Move `GradientStop`, helper functions `hexToRgb`, `rgbToHex`, `lerpRgb`, `interpolateColor`, `resolveSlot`, and the `CustomGradientEditor` component from `RightPanel.tsx`.
- Move the `ArrowsClockwise`, `ArrowsLeftRight`, `Plus` imports if they are only used by the gradient editor.
- Keep the component's public prop type: `onCssChange?: (css: string) => void`.
- Update `RightPanel.tsx` to import `CustomGradientEditor` from `./right-panel/CustomGradientEditor`.
- If `CustomGradientEditor` also needs the `buttonVariants` export (part of plan 007), import `buttonVariants` from `@product-show/ui/lib/button-variants` after that split is done.

Also, consider extracting the `BackgroundTabs` sub-component (the color-tone picker around lines 540-720) into `right-panel/BackgroundTabs.tsx` only if it is clearly separable and reduces `RightPanel` below 300 lines.

### 2. `TimelinePanel.tsx`

The existing `TimelineRuler` is already a helper. Extract the following into sibling files under `apps/web/src/routes/studio/-components/studio/editor/timeline/`:

- `timeline-constants.ts` (also part of plan 007): `PREVIEW_FPS_OPTIONS`, `MIN_DURATION_SEC`, `MAX_DURATION_SEC`, `DURATION_PRESETS_SEC`, `clampDurationSec`, `TIMELINE_H_*`, `TIMELINE_COLLAPSED_KEY`, `PreviewFps`.
- `TimelineRuler.tsx`: the ruler SVG/markers component.
- `TimelineToolbar.tsx`: the top duration/play/resolution controls.
- `TimelineTrackList.tsx`: the rows of product/layout zones and drag handles.

Leave in `TimelinePanel.tsx` only: prop types, main state coordination, keyboard/resize/pointer event wiring, and the final JSX composition.

### 3. `StudioPage.tsx`

Extract the presentational top bar and main editor layout into local subcomponents inside the same file first; then move them to separate files if that is cleaner:

- `StudioHeader` (lines 450-490 approx): tab switcher, undo/redo buttons, play/export buttons.
- `StudioEditorLayout` (lines 490-540 approx): the three-panel canvas/left/right layout.

Keep all state, history, localStorage, and event handlers in `StudioPage.tsx`. The extracted components are presentational and receive props.

### 4. `ProjectsView.tsx`

Extract:

- `ProjectFolderList` (left sidebar)
- `ProjectGrid` (main grid)
- `CreateFolderDialog` (new-folder form)

Each becomes a small component in the same `projects/` directory or in new sibling files.

## Repo conventions

- Use kebab-case file names for helper/utility files and PascalCase for components.
- Keep type imports explicit; do not use barrel imports for internal refactor targets unless required by existing public API.
- Preserve Bahasa Indonesia comments and `console.warn` strings.
- Do not change component prop names or public behavior.

## Steps

1. Extract `CustomGradientEditor` from `RightPanel.tsx` to `right-panel/CustomGradientEditor.tsx`. Verify `RightPanel` no longer reports `no-giant-component`.
2. Optionally extract `BackgroundTabs` from `RightPanel.tsx`.
3. Extract `TimelineRuler`, `TimelineToolbar`, `TimelineTrackList` from `TimelinePanel.tsx` into `timeline/` files. Move constants to `timeline-constants.ts`.
4. Extract `StudioHeader` and `StudioEditorLayout` from `StudioPage.tsx`.
5. Extract `ProjectFolderList`, `ProjectGrid`, `CreateFolderDialog` from `ProjectsView.tsx`.
6. Run `npx react-doctor@latest --scope changed` and verify `no-giant-component` diagnostics for these four files are gone and the score does not regress.
7. Run `pnpm biome check` and `pnpm tsc --noEmit`.

## Boundaries

- Do NOT introduce new state libraries or context. Keep prop drilling for now.
- Do NOT change product behavior or UI text.
- Do NOT change the exported component names (`StudioPage`, `RightPanel`, `TimelinePanel`, `ProjectsView`); their files remain the public entry points.
- STOP if an extraction requires passing more than ~12 props; in that case, keep the section in the parent file and note it as a future context/memo refactor.

## Verification

- **Mechanical**: `npx react-doctor@latest --scope changed` clears the four `no-giant-component` diagnostics and the score does not drop.
- **Mechanical**: `pnpm biome check` and `pnpm tsc --noEmit` pass.
- **Behavior check**: `/studio` loads and all panels (gradient, timeline, projects, canvas) behave as before.
- **Done when**: the four flagged components are below the threshold, the build passes, and the user path is unchanged.
