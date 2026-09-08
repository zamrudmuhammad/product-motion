# improve-react plans — product-show

Commit: `53b4cbd`

| # | Plan | Severity | Category | Rule(s) | Status | Depends on |
|---|------|----------|----------|---------|--------|------------|
| 001 | [fix-ref-writes-in-render](./001-fix-ref-writes-in-render.md) | HIGH | Bugs & correctness | `react-doctor/no-ref-current-in-render` | Done | none |
| 002 | [guard-browser-global-portals](./002-guard-browser-global-portals.md) | HIGH | Bugs & correctness | `react-doctor/no-unguarded-browser-global-in-render-or-hook-init` | Done | none |
| 003 | [versioned-localstorage-persistence](./003-versioned-localstorage-persistence.md) | MEDIUM | Bugs & correctness | `react-doctor/client-localstorage-no-version` | Done | none |
| 004 | [split-giant-components](./004-split-giant-components.md) | MEDIUM | Maintainability & architecture | `react-doctor/no-giant-component` | Done | 001, 005 |
| 005 | [remove-effect-callback-backchannels](./005-remove-effect-callback-backchannels.md) | MEDIUM | Bugs & correctness | `react-doctor/no-prop-callback-in-effect`, `no-pass-live-state-to-parent`, `no-pass-data-to-parent` | Done | none |
| 006 | [add-accessible-labels](./006-add-accessible-labels.md) | MEDIUM | Accessibility | `react-doctor/control-has-associated-label`, `no-placeholder-only-field`, `no-static-element-interactions`, `click-events-have-key-events`, `label-has-associated-control`, `html-no-nested-interactive` | Done | none |
| 007 | [separate-non-component-exports](./007-separate-non-component-exports.md) | MEDIUM | Maintainability & architecture | `react-doctor/only-export-components` | Done | none |
| 008 | [remaining-warnings](./008-remaining-warnings.md) | LOW | Maintainability / verification hygiene | multiple | Done | none |
| 009 | [review-canvas-drag-refactor](./009-review-canvas-drag-refactor.md) | MEDIUM | Maintainability & architecture (manual review) | n/a | Done | none |

Recommended order:
1. 001, 002, 003 (pure bug fixes, no API changes)
2. 005 (removes effect back-channels; should be done before 004 because it changes the shape of RightPanel/TimelinePanel internals)
3. 007 (file moves; mechanical)
4. 004 (large refactor; depends on 001/005 being settled)
5. 006 (a11y additions; many small edits)

## Implementation status

All plans were implemented in the `improve-react-fixes` worktree.

Final verification run:

- `npx tsc --noEmit` — passed
- `pnpm biome check` — passed
- `pnpm biome lint` — passed
- `pnpm turbo run lint` — passed
- `pnpm turbo run build` — passed
- `npx react-doctor@latest --json -y --no-telemetry --project apps/web` — `ok: true`, `errorCount: 0`, `warningCount: 4`

The 4 remaining warnings are classified in [008 — remaining-warnings](./008-remaining-warnings.md).
