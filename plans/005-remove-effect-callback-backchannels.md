# 005 — Remove effect-driven parent callbacks in RightPanel and TimelinePanel

- **Status**: TODO
- **Commit**: 53b4cbd
- **Severity**: MEDIUM
- **Category**: Bugs & correctness
- **Rule**: react-doctor/no-prop-callback-in-effect, react-doctor/no-pass-live-state-to-parent, react-doctor/no-pass-data-to-parent
- **Estimated scope**: 2 files, moderate refactor

## Problem

`RightPanel` and `TimelinePanel` use `useEffect` to call parent callbacks with derived or local state. This is the "pass data/state to parent" anti-pattern flagged by three related rules.

`apps/web/src/routes/studio/-components/studio/editor/RightPanel.tsx:247-249`:

```tsx
  useEffect(() => {
    onCssChangeRef.current?.(gradientCss)
  }, [gradientCss])
```

`apps/web/src/routes/studio/-components/studio/editor/TimelinePanel.tsx:242-244`:

```tsx
  useEffect(() => {
    onHighlightCopy?.(highlightId)
  }, [highlightId, onHighlightCopy])
```

Both effects run whenever the derived value changes, even when the change is a consequence of a user interaction that could directly notify the parent. The canonical fix is to notify the parent from the event that changes the value, not from an effect.

## Target

For both components, remove the `useEffect` that calls the parent, keep the derived value as `useMemo`, and introduce a pure helper that computes the value from the next state. Call the parent callback from the event handlers/setters with the computed next value.

### RightPanel (`CustomGradientEditor`)

The relevant state is `type`, `angle`, and `stops`. The CSS string is a pure function of these three.

1. Keep the existing `sorted` derivation (or use `useMemo`, but not required for this rule).
2. Extract a pure helper at module scope or inside the component:

```tsx
function buildGradientCss(type: 'linear' | 'radial', angle: number, stops: GradientStop[]) {
  const sorted = [...stops].sort((a, b) => a.pos - b.pos)
  return type === 'linear'
    ? `linear-gradient(${angle}deg, ${sorted
        .map((s) => {
          const alpha = s.opacity < 100 ? `, ${s.opacity / 100}` : ''
          const [r, g, b] = hexToRgb(s.color)
          const colorStr = alpha ? `rgba(${r}, ${g}, ${b}${alpha})` : s.color
          return `${colorStr} ${s.pos}%`
        })
        .join(', ')})`
    : `radial-gradient(circle at center, ${sorted
        .map((s) => {
          const alpha = s.opacity < 100 ? `, ${s.opacity / 100}` : ''
          const [r, g, b] = hexToRgb(s.color)
          const colorStr = alpha ? `rgba(${r}, ${g}, ${b}${alpha})` : s.color
          return `${colorStr} ${s.pos}%`
        })
        .join(', ')})`
}
```

3. Remove the `onCssChangeRef` ref and the effect. `gradientCss` can still be rendered from the same inline expression or from `useMemo`, but it is no longer used to trigger the parent.

4. In every setter that changes `type`, `angle`, or `stops`, call `onCssChange?.(buildGradientCss(nextType, nextAngle, nextStops))` with the next values. The setters are:

- `setType` call from the `<select onChange>`
- `rotateAngle`
- `updateStop`
- `addStop`
- `removeStop`
- `reverseStops`

Example for `setType`:

```tsx
<select
  value={type}
  onChange={(e) => {
    const nextType = e.target.value as 'linear' | 'radial'
    setType(nextType)
    onCssChange?.(buildGradientCss(nextType, angle, stops))
  }}
>
```

For `updateStop`, the functional `setStops` form is required to access the next `stops` array:

```tsx
const updateStop = (id: string, patch: Partial<GradientStop>) => {
  setStops((prev) => {
    const next = prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    onCssChange?.(buildGradientCss(type, angle, next))
    return next
  })
}
```

`addStop` already computes `newStop`; build the `next` array and call `onCssChange`:

```tsx
const addStop = (posPercent?: number) => {
  ...
  const newStop: GradientStop = { ... }
  const next = [...stops, newStop]
  setStops(next)
  setSelectedId(newId)
  onCssChange?.(buildGradientCss(type, angle, next))
}
```

`removeStop`:

```tsx
const removeStop = (id: string) => {
  if (stops.length <= 2) return
  const next = stops.filter((s) => s.id !== id)
  setStops(next)
  if (selectedId === id) {
    setSelectedId(next[0]?.id || '')
  }
  onCssChange?.(buildGradientCss(type, angle, next))
}
```

`reverseStops`:

```tsx
const reverseStops = () => {
  const next = stops.map((s) => ({ ...s, pos: 100 - s.pos }))
  setStops(next)
  onCssChange?.(buildGradientCss(type, angle, next))
}
```

`rotateAngle`:

```tsx
const rotateAngle = () => {
  const nextAngle = (angle + 45) % 360
  setAngle(nextAngle)
  onCssChange?.(buildGradientCss(type, nextAngle, stops))
}
```

The ref `onCssChangeRef` and the `useEffect` that reads it are removed entirely.

### TimelinePanel

`highlightId` is a pure function of `openCopyId`, `focusedCopyId`, `openExtraId`, and `selectedId`.

1. Extract a pure helper near the top of `TimelinePanel`:

```tsx
function resolveHighlightId(
  openCopyId: CopyItemId | null,
  focusedCopyId: CopyItemId | null,
  openExtraId: 'logo' | 'product_info' | 'clipart_badge' | null,
  selectedId: LayoutItemId | null,
): CopyItemId | null | 'product_headline' | 'clipart_badge' | 'logo' {
  return (
    openCopyId ??
    focusedCopyId ??
    (openExtraId === 'product_info'
      ? 'product_headline'
      : openExtraId === 'clipart_badge'
        ? 'clipart_badge'
        : openExtraId === 'logo'
          ? 'logo'
          : selectedId)
  )
}
```

2. Replace the inline `highlightId` with `useMemo`:

```tsx
const highlightId = useMemo(
  () => resolveHighlightId(openCopyId, focusedCopyId, openExtraId, selectedId),
  [openCopyId, focusedCopyId, openExtraId, selectedId],
)
```

3. Remove the `useEffect` that calls `onHighlightCopy?.(highlightId)`.

4. In every setter that can change one of the inputs, compute the new `highlightId` and call `onHighlightCopy?.(newHighlightId)`. The existing setters include:

- `selectTimelineItem(itemId)` — sets `selectedId`
- `toggleCopy(id)` — sets `openCopyId`
- `toggleExtra(id)` — sets `openExtraId`
- `setFocusedCopyId` — direct setter for `focusedCopyId`
- `setOpenCopyId` — direct setter for `openCopyId`
- `setOpenExtraId` — direct setter for `openExtraId`

For each direct `setX` call that is tied to a user event, replace with a small wrapper. For example:

```tsx
const handleFocusCopy = (id: CopyItemId | null) => {
  setFocusedCopyId(id)
  onHighlightCopy?.(resolveHighlightId(openCopyId, id, openExtraId, selectedId))
}
```

For `selectTimelineItem`, after `setSelectedId`, call:

```tsx
onHighlightCopy?.(resolveHighlightId(openCopyId, focusedCopyId, openExtraId, itemId))
```

For `toggleCopy`, after `setOpenCopyId` is set to the next value, call:

```tsx
onHighlightCopy?.(resolveHighlightId(nextOpenCopyId, focusedCopyId, openExtraId, selectedId))
```

The cleanup effect `useEffect(() => () => onHighlightCopy?.(null), [onHighlightCopy])` can remain because it is an unmount cleanup, not a live-state notification.

## Repo conventions to follow

- Keep the exact prop names (`onCssChange`, `onHighlightCopy`).
- Use functional `setState` when the next state is needed synchronously.
- Keep the existing type definitions; if a helper needs a type that is not exported, import it or duplicate the type locally.
- Preserve Bahasa Indonesia console strings and comments.

## Steps

1. Open `RightPanel.tsx`. Remove `onCssChangeRef` and the `useEffect` at 247-249. Add `buildGradientCss`. Update all gradient setters to call `onCssChange?.(buildGradientCss(...))` with the next values.
2. Open `TimelinePanel.tsx`. Remove the `useEffect` at 242-244. Add `resolveHighlightId`. Replace the inline `highlightId` derivation with `useMemo`. Update each setter that changes `selectedId`, `openCopyId`, `focusedCopyId`, or `openExtraId` to call `onHighlightCopy?.(resolveHighlightId(...))` with the next values.
3. Run `npx react-doctor@latest --scope changed`. The `no-prop-callback-in-effect`, `no-pass-live-state-to-parent`, and `no-pass-data-to-parent` diagnostics for these files must disappear and the score must not regress.
4. Run `pnpm biome check` and `pnpm tsc --noEmit`.

## Boundaries

- Do NOT lift state to `StudioPage` unless the local event-driven approach becomes unmanageable during implementation.
- Do NOT change the public props of `RightPanel`, `CustomGradientEditor`, or `TimelinePanel`.
- Do NOT remove the unmount cleanup effect in `TimelinePanel` unless it causes a new rule violation.
- Do NOT duplicate the gradient CSS string inline in each setter; use the helper.

## Verification

- **Mechanical**: `npx react-doctor@latest --scope changed` clears the three related diagnostics and the score does not drop.
- **Mechanical**: `pnpm biome check` and `pnpm tsc --noEmit` pass.
- **Behavior check**: In `/studio`, change the background gradient in `RightPanel` and switch timeline items/copies in `TimelinePanel`. The parent state (`backgroundStyle` and `highlightedCopyId`) must update immediately and the canvas/preview must react.
- **Done when**: the rule diagnostics are gone, the build passes, and the two callbacks still notify the parent on user actions.
