# 009 — Review & refactor canvas drag/layout system (post-motion-panel commits)

- **Status**: DONE (Part A/B/C implemented; behavioral browser check intentionally skipped, see Verification)
- **Commit**: 8cdafce (re-verified against working tree at same commit — file paths/line numbers below reflect actual code)
- **Severity**: MEDIUM
- **Category**: Maintainability & architecture (manual review, not a react-doctor rule)
- **Estimated scope**: 1 large hook refactor + repo-wide dependency check, read/investigate only for items 2-3
- **Applies rule**: `apps/web/AGENTS.md` §5a (pure-logic extraction is not bound by the 12-props stop condition)

## Context

7 commits landed on `main` (not yet pushed/PR'd) adding: motion panel (card transitions, easing presets), layers panel, and product reordering in the timeline with FLIP animation. Diff vs `origin/main`: 71 files, +4680/-1317. This plan targets the highest-leverage findings from a manual read of that diff — it does **not** re-run react-doctor; treat findings as a senior-engineer read, and re-verify each `file:line` before acting since the codebase may have moved on.

## Problem

### 1. `useCanvasLayoutDrag.ts` grew into an oversized, hard-to-test hook

`apps/web/src/routes/studio/-components/studio/editor/templates-engine/canvas-engine/useCanvasLayoutDrag.ts` gained +398/-45 lines in this diff and is now **766 lines** (re-checked directly in the file, not just the diff stat). It mixes, in one closure with many mutable `useRef`s:

- DOM hit-testing / geometry resolution — still inline: `placeHitAtPoint` (L123), `dropIndex` (L192), `resolveCard` (L458), `cardIndexOf` (L483), `frozenRect` (L498)
- a "frozen rect" cache captured at drag start (`frozenRef`, `baseRef`)
- swap-vs-insert intent detection — still inline: `swapCandidateAt` (L502), plus `swapRef`, `insertedRef`
- placement/colSpan calculation — still inline: `withPlacement` (L387), `verticalSlotAt` (L407), plus `aimsRight` heuristics with a magic `0.3` width threshold
- a hand-rolled re-render guard built from a string signature (the `sig` computed inline in `onRootPointerMove`)

**Important — already partially extracted, don't re-extract:** `apps/web/.../canvas-engine/geometry.ts` already exists (predates this diff, from commit `31a2f82`) and the hook already imports `colFromX`, `dragKind`, `rangedFromStart` from it (L16: `import { colFromX, dragKind, rangedFromStart } from "./geometry";`). Do **not** create a new file also named `geometry.ts`, and do **not** move `rangedFromStart` — it's already out of the hook. The functions still needing extraction are the ones listed above with line numbers.

Several inline comments describe specific workarounds discovered by trial and error (e.g. "hold bypass is for MOVE only", "the card-zone bandel bug", "computing it separately... made the recompute trigger lag one column behind"). This is a strong signal the logic has accreted past the point where a single hook is the right shape — it is hard to unit test (most of it depends on live `getBoundingClientRect()` calls) and risky to modify without deep context.

### 2. Possible template duplication vs. the new `TemplateCardChrome` consolidation

In the same diff, `ArcCarouselTemplate.tsx` (-417/+~226 net) and `ShuffleOneTemplate.tsx` were refactored to pull shared rendering into `TemplateCardChrome` / `ProductCardShell` and `resolveEasing`. This consolidation looks correct in direction, but it's unverified whether every template under `templates-engine/catalog/**` (including the newly added `FilmstripTemplate.tsx`) was migrated, or whether some still duplicate the old per-template layout/easing logic.

### 3. Unmapped cross-package dependents of the refactored canvas elements

The repo is a monorepo (`apps/web`, `packages/ui`, `packages/auth-client`, `workers/auth-api`). The diff touches `canvas-elements/ProductCardShell.tsx`, `TemplateCardChrome.tsx` (new), and others. It has not been confirmed whether anything outside `apps/web` (e.g. `packages/ui`) imports these, which would make this refactor's blast radius larger than "one app".

## Target

### Part A — Split `useCanvasLayoutDrag.ts` (do this part)

Split the hook into pure, independently testable units, without changing drag/drop behavior. Note the module names below are chosen to NOT collide with the existing `canvas-engine/geometry.ts` (see Problem section) — these are new sibling files in `canvas-engine/`, not a `drag/` subfolder, matching the flat layout of existing siblings (`grid-pack.ts`, `zone-style.ts`):

1. **`canvas-engine/hit-testing.ts`** — pure functions that take DOM rects (not elements) and pointer coordinates, return hit/index results. Extract `resolveCard` (L458), `placeHitAtPoint` (L123), `dropIndex` (L192), `cardIndexOf` (L483), `frozenRect` (L498) — change their signatures to accept plain `DOMRect`/`{x,y}` inputs instead of querying the DOM directly, so they can be unit-tested with mock rects. The hook keeps the `querySelector` calls and passes the resulting rects in.
2. **`canvas-engine/placement.ts`** — pure functions for `withPlacement` (L387) and `verticalSlotAt` (L407), plus the `aimsRight` heuristic currently inline inside `dropIndex` (keep the `0.3` threshold as a named constant, e.g. `RIGHT_AIM_ZONE_RATIO = 0.3`, with a one-line comment on what it represents). Do NOT move `rangedFromStart` — it already lives in `geometry.ts` and is unrelated to this extraction.
3. **`canvas-engine/swap-detection.ts`** — `swapCandidateAt` (L502) and the swap-vs-insert decision math (`insertedRef`'s *state* stays in the hook; the pure candidate-selection logic moves here).
4. **`useCanvasLayoutDrag.ts`** keeps: all `useRef`/`useState` orchestration, DOM querying, event handlers (`onItemPointerDown`, `onRootPointerMove`, pointerup), and calls into the three new modules for the actual decisions.

Do not change the public return shape of the hook (`{ liveLayout, swap, drag, onRootPointerMove, ... }`) or any prop/behavior consumed by `ArcCarouselTemplate.tsx`, `ShuffleOneTemplate.tsx`, `FilmstripTemplate.tsx`, or other callers.

### Part B — Duplication check (investigate, report only — do not refactor without a follow-up plan)

List every file under `apps/web/src/routes/studio/-components/studio/editor/templates-engine/catalog/**` and confirm each product card template imports `TemplateCardChrome`/`ProductCardShell` from `../../canvas-elements` and `resolveEasing` from `../../timeline/motion` rather than reimplementing card chrome or easing math locally. Report any template that still has its own duplicate implementation as a new finding (do not fix inline — this needs its own scoped plan since the fix shape may differ per template).

### Part C — Dependency map (investigate, report only)

Grep the whole repo (`packages/ui`, `packages/auth-client`, `workers/auth-api`, and `apps/web` outside `templates-engine`) for imports of `ProductCardShell`, `TemplateCardChrome`, `BackgroundTone`, and other files touched in `canvas-elements/` in this diff. Report the list of external consumers found (or confirm none exist outside `apps/web/.../templates-engine`).

## Repo conventions

- Kebab-case for new utility files (`hit-testing.ts`, `placement.ts`, `swap-detection.ts`), matching existing siblings like `layout-items.ts`, `zone-style.ts`, `grid-pack.ts`.
- Keep the Bahasa Indonesia + English mixed comments as-is; when moving a comment to a new file, keep its original wording.
- Preserve all existing JSDoc-style `/** ... */` explanatory comments on the moved functions — they encode non-obvious workarounds and are load-bearing documentation, not clutter to delete.
- Do not introduce a new state management library; this is a pure code-organization change.
- Per `AGENTS.md` §5a: this extraction is exempt from the "~12 props" stop condition since it produces plain functions, not child components — do not stop or fall back to "keep it in the hook" reasoning based on prop count.

## Steps

1. Read the current `useCanvasLayoutDrag.ts` in full and confirm the function boundaries and line numbers described above still match (this plan was verified at commit `8cdafce` — re-check if `HEAD` has moved).
2. Create `canvas-engine/hit-testing.ts`, `placement.ts`, `swap-detection.ts` and move the corresponding pure logic, adjusting function signatures to take rects/coordinates as parameters instead of querying the DOM.
3. Update `useCanvasLayoutDrag.ts` to import from the three new modules and pass in the DOM-derived rects at the call sites.
4. Confirm no behavior changed: `pnpm tsc --noEmit`, `pnpm biome check`.
5. Manually verify in the running app (`/studio`): drag-reorder a product card within a multi-card template (Shuffle/Arc), drag an item between header/footer zones, and resize via the photo/bar boundary — behavior must be identical to before the split.
6. For Part B: list all files in `templates-engine/catalog/**`, grep each for `TemplateCardChrome`/`ProductCardShell`/`resolveEasing` imports, and produce a short table (template name → uses shared chrome? yes/no) in this plan's "Findings" section (append below, don't overwrite Target/Steps).
7. For Part C: grep `packages/ui`, `packages/auth-client`, `workers/auth-api` for imports of the touched `canvas-elements/*` files and record results in the same "Findings" section.

## Boundaries

- Do NOT change any drag/drop/placement/swap behavior — this is a structural split only.
- Do NOT touch `ArcCarouselTemplate.tsx`, `ShuffleOneTemplate.tsx`, `FilmstripTemplate.tsx`, or any other template file as part of Part A.
- Do NOT act on Part B/C findings by refactoring templates or cross-package code in this plan — report them; a human/agent decides whether to write a follow-up plan.
- STOP and report back (do not guess) if extracting a function reveals it depends on more `useRef` state than expected — that function stays in the hook instead of being force-extracted.

## Verification

- **Mechanical**: `pnpm tsc --noEmit` and `pnpm biome check` pass with no new errors. — **DONE**, both clean; `pnpm turbo run build --filter=web` also passed.
- **Behavior check**: manual drag-and-drop test in `/studio` on at least one multi-card template (Arc or Shuffle) and one single-card template — reorder, resize, and header/footer placement all behave exactly as before the refactor. — **NOT DONE**: skipped per user preference to avoid heavy browser-based debugging loops. Part A was a pure code-motion refactor (closures turned into explicit parameters, zero logic changes), so risk is low, but a manual smoke test of drag-reorder/resize before shipping is still recommended.
- **Done when**: `useCanvasLayoutDrag.ts` calls into the three new pure modules, no behavior changed, and the Findings section for Parts B and C is filled in with concrete file lists (not "TODO"). — **DONE**, see Findings below.

## Findings (Part B & C)

**Part B — template duplication check: clean, no follow-up needed.**

Only 3 template files exist under `templates-engine/catalog/**` (the older cinematic/fashion/minimal/social templates referenced in the original diff stat have been fully removed from the codebase, not merely left unmigrated):

| Template | Uses `TemplateCardChrome`/`ProductCardShell`? | Uses `resolveEasing`? |
|---|---|---|
| `catalog/cards/ArcCarouselTemplate.tsx` | Yes | Yes |
| `catalog/cards/FilmstripTemplate.tsx` | Yes | Yes |
| `catalog/ecommerce/ShuffleOneTemplate.tsx` | Yes | Yes |

All three import from `../../canvas-elements` and `../../timeline/motion` consistently. No template reimplements card chrome or easing math locally.

**Part C — cross-package dependency map: clean, no external consumers.**

Grepped for `ProductCardShell`, `TemplateCardChrome`, `BackgroundTone`, `CtaChip`, `MediaZoneItem`, `ProductInfoBlock`, `CustomTextNode`, `CustomImageNode`, `ClipartBadge`, `BrandMark` across:
- `packages/ui/src` — 0 matches
- `packages/auth-client/src` — 0 matches
- `workers/auth-api/src` — 0 matches
- `apps/web/src` outside `templates-engine/` — 0 matches

The refactored canvas elements are consumed only within `templates-engine` itself. This refactor's blast radius is confirmed to be contained to `apps/web`, not the wider monorepo.
