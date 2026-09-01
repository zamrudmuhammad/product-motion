# 006 — Add accessible labels to studio controls

- **Status**: TODO
- **Commit**: 53b4cbd
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Rules**: `react-doctor/control-has-associated-label`, `react-doctor/no-placeholder-only-field`, `react-doctor/no-static-element-interactions`, `react-doctor/click-events-have-key-events`, `react-doctor/label-has-associated-control`, `react-doctor/html-no-nested-interactive`
- **Estimated scope**: 14 files, small attribute-only edits

## Problem

React Doctor reports 42 accessibility diagnostics across the `/studio` route. The highest user impact comes from unlabeled controls, placeholder-only fields, and `div`/`span` elements with click handlers. The plan below is a line-by-line table of the current control and the minimal fix. All changes are attribute-only; do not alter visual design or behavior.

## Canonical fixes

- `control-has-associated-label` → add `aria-label="..."` to `<select>`, `<input>`, or icon-only `<button>`; or wrap with a visible `<label>` with `htmlFor`.
- `no-placeholder-only-field` → add a visible associated `<label>` (or `aria-label` if the design does not support visible labels) while keeping the placeholder.
- `no-static-element-interactions` → change `<div>`/`<span>` with `onClick` to `<button type="button">` or add `role="button" tabIndex={0}` plus an `onKeyDown` that fires on `Enter`/`Space`.
- `click-events-have-key-events` → same as above (use `<button>` or add keyboard handler).
- `label-has-associated-control` → ensure every `<label>` has `htmlFor` matching the input `id`, or wrap the input inside the label.
- `html-no-nested-interactive` → do not put focusable `<button>` inside a focusable ancestor with `tabIndex`. Remove the ancestor `tabIndex` or change its role.

## Line-by-line fixes

### `LayoutOrganizer.tsx:244`

```tsx
<input
  ref={textInputRef}
  type="text"
  value={node?.text ?? ''}
  onPointerDown={(e) => e.stopPropagation()}
  onChange={(e) => onUpdateLayout(...)}
  onFocus={() => onFocusCopy(itemId)}
  onBlur={() => onFocusCopy((prev) => (prev === itemId ? null : prev))}
  placeholder="Text"
  aria-label="Copy text"
  className={FIELD}
/>
```

### `LeftPanel.tsx:242`

```tsx
<label
  htmlFor={`product-image-${item.id}`}
  onClick={() => { activeUploadId.current = item.id }}
  className="..."
  title="Upload product image"
>
```

Add an `id` to the hidden/actual file input and a `htmlFor` to the label. If the file input is not rendered here, change the `<label>` to a `<button type="button" aria-label="Upload product image">`.

### `LeftPanel.tsx:258` and `LeftPanel.tsx:265`

```tsx
<div className="ml-2 flex flex-1 flex-col">
  <label className="text-[9px] font-medium text-muted-foreground" htmlFor={`product-headline-${item.id}`}>
    Headline
  </label>
  <input
    id={`product-headline-${item.id}`}
    type="text"
    value={item.headline}
    onChange={(e) => onUpdateProduct(item.id, { headline: e.target.value })}
    placeholder="Headline"
    className="..."
  />
  <label className="text-[9px] font-medium text-muted-foreground" htmlFor={`product-desc-${item.id}`}>
    Description
  </label>
  <input
    id={`product-desc-${item.id}`}
    type="text"
    value={item.description}
    onChange={(e) => onUpdateProduct(item.id, { description: e.target.value })}
    placeholder="Description"
    className="..."
  />
</div>
```

If the visible label conflicts with the design, use `aria-label="Headline"` and `aria-label="Description"` instead.

### `RightPanel.tsx:342`

```tsx
<select
  value={type}
  onChange={(e) => setType(e.target.value as 'linear' | 'radial')}
  aria-label="Gradient type"
  className="..."
>
```

### `RightPanel.tsx:384` (gradient bar)

```tsx
<div
  ref={barRef}
  onClick={onBarClick}
  role="button"
  tabIndex={0}
  aria-label="Gradient editor bar"
  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onBarClick(e as any) } }}
  className="..."
  style={{ background: gradientCss }}
>
```

### `RightPanel.tsx:439` (gradient stop row)

```tsx
<div
  key={s.id}
  onClick={() => setSelectedId(s.id)}
  role="button"
  tabIndex={0}
  aria-label={`Gradient stop at ${s.pos}%`}
  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId(s.id) } }}
  className="..."
>
```

### `RightPanel.tsx:455` (color picker label)

```tsx
<label className="..." htmlFor={`stop-color-${s.id}`}>
  <span className="..." style={{ background: s.color }} />
  <input
    id={`stop-color-${s.id}`}
    type="color"
    value={s.color}
    onChange={(e) => updateStop(s.id, { color: e.target.value.toUpperCase() })}
    className="..."
  />
</label>
```

### `RightPanel.tsx:464` (hex input)

```tsx
<input
  type="text"
  value={s.color.replace('#', '').toUpperCase()}
  onChange={(e) => { ... }}
  aria-label="Hex color"
  className="..."
/>
```

### `RightPanel.tsx:478` (opacity input)

```tsx
<input
  type="number"
  min={0}
  max={100}
  value={s.opacity}
  onChange={(e) => ...}
  aria-label="Opacity percent"
  className="..."
/>
```

### `RightPanel.tsx:495` (remove stop button)

```tsx
<button
  type="button"
  onClick={(e) => { ... }}
  disabled={stops.length <= 2}
  aria-label="Remove stop"
  className="..."
>
```

### `RightPanel.tsx:646` (tone harmony, `html-no-nested-interactive`)

The outer `<div role="slider" tabIndex={0}>` at 624 contains focusable `<button>` children. Remove `tabIndex={0}` from the outer `div` (the slider is not actually interactive; only the tone buttons are). If the slider role is intended, implement it as a single focusable `role="slider"` with arrow-key handling and do not nest buttons. Simplest safe fix:

```tsx
<div
  role="group"
  aria-label="Tone harmony"
  className="..."
>
```

Remove `role="slider"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and `tabIndex={0}`.

### `RightPanel.tsx:671` (hex input in solid color)

```tsx
<div className="relative flex-1">
  <label htmlFor="base-color-hex" className="sr-only">Hex color</label>
  <span className="pointer-events-none ...">#</span>
  <input
    id="base-color-hex"
    type="text"
    value={inputHex}
    onChange={(e) => handleHexInputChange(e.target.value)}
    placeholder="000000"
    aria-label="Hex color"
    className="..."
  />
</div>
```

### `TimelinePanel.tsx:801` (layout row)

```tsx
<div
  key={item.id}
  data-layout-row={item.id}
  onClick={() => selectTimelineItem(item.id)}
  role="button"
  tabIndex={0}
  aria-label={`Select ${item.label}`}
  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectTimelineItem(item.id) } }}
  className="..."
>
```

### `TimelinePanel.tsx:825` (track seek area)

The `<div>` at 867 (inside the same row) also has `onClick` for seeking. Apply the same pattern at both 825 and 867: add `role="button" tabIndex={0}` and `onKeyDown` with `Enter`/`Space` or convert to `<button type="button">` if styling permits. The exact elements are:

- 825: the inner `<div>` inside `<LayoutRowEditor>`? Actually the rule points to the track click area inside the row. Wrap that area in a `<button type="button" aria-label="Seek to ${item.label}">` or add the `role/button/tabIndex/onKeyDown` attributes.
- 867: the `<div ... onClick={...}>` at 867 with the seek logic. Same fix.

### `ShuffleOneTemplate.tsx:124`

```tsx
<div
  data-canvas-hit=""
  className={`...`}
  onClick={() => onSelect?.(id)}
  role="button"
  tabIndex={0}
  aria-label={`Select ${id}`}
  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(id) } }}
>
```

### `FeedbackView.tsx:90`, `FeedbackView.tsx:118`, `FeedbackView.tsx:150`

These `<label>` elements do not have `htmlFor`. Wrap the relevant inputs inside the label or add matching `htmlFor`/`id` pairs. Current code:

```tsx
<label className="block text-xs font-semibold ...">Kategori Feedback</label>
... buttons (not a label issue for buttons, but the rule fired here)
```

For the three `label-has-associated-control` diagnostics, the likely culprits are the `<textarea>` at 153 and the two button groups. If the buttons are not meant to be label-associated, remove the `<label>` and use a `<span>` or `<h3>` for the section title. If a `<label>` is intended for the textarea, add `htmlFor="feedback-message"` and `id="feedback-message"` to the `<textarea>`.

Simplest fix for 90 and 118 (button-group headings):

```tsx
<span className="block text-xs font-semibold text-foreground mb-2">Kategori Feedback</span>
```

For 150 (textarea heading):

```tsx
<label htmlFor="feedback-message" className="...">Pesan & Detail Saran</label>
<textarea id="feedback-message" ... />
```

### `ProjectsView.tsx:162`

```tsx
<label htmlFor="new-folder-name" className="sr-only">Folder name</label>
<input
  id="new-folder-name"
  type="text"
  autoFocus
  value={newFolderName}
  onChange={(e) => setNewFolderName(e.target.value)}
  placeholder="Folder name..."
  className="..."
/>
```

### `ProjectsView.tsx:233`

```tsx
<div
  key={folder.id}
  onClick={() => setSelectedFolderId(folder.id)}
  role="button"
  tabIndex={0}
  aria-label={`Select folder ${folder.name}`}
  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedFolderId(folder.id) } }}
  className="..."
>
```

### `ProjectsView.tsx:295`

```tsx
<div className="relative max-w-sm flex-1">
  <MagnifyingGlass ... />
  <label htmlFor="project-search" className="sr-only">Search projects</label>
  <input
    id="project-search"
    type="text"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder="Search in folder..."
    className="..."
  />
</div>
```

### `ProjectsView.tsx:366`

```tsx
<select
  value={proj.folderId || ''}
  onChange={(e) => ...}
  aria-label="Move to folder"
  className="..."
>
```

### `CopyStylePopover.tsx:281`, `CopyStylePopover.tsx:294`, `CopyStylePopover.tsx:418`, `CopyStylePopover.tsx:433`

These are `<select>` or `<input type="color">` without labels. Add `aria-label`:

- 281: `aria-label="Font family"`
- 294 (font weight select): `aria-label="Font weight"`
- 418 (color input): `aria-label="Text color"`
- 433 (fill color input): `aria-label="Button fill"`

### `item-extra-settings.tsx:167`, `item-extra-settings.tsx:172`, `item-extra-settings.tsx:359`, `item-extra-settings.tsx:502`, `item-extra-settings.tsx:513`, `item-extra-settings.tsx:525`, `item-extra-settings.tsx:598`, `item-extra-settings.tsx:633`

- 167: badge color `<label>` → add `htmlFor` or wrap input and give input an `id` and `aria-label="Badge color"`.
- 172: text color `<label>` → `aria-label="Text color"` or `htmlFor`.
- 359: brand name `<input placeholder="Brand name..."` → add visible `<label htmlFor="brand-name">Brand Name</label>` or `aria-label="Brand name"`.
- 502: font weight `<select>` → `aria-label="Font weight"`.
- 513: font size `<select>` → `aria-label="Font size"`.
- 525: color `<input type="color">` → `aria-label="Color"`.
- 598: badge kind `<select>` → `aria-label="Badge style"`.
- 633: badge custom text `<textarea>` → add visible `<label htmlFor="badge-text">Badge text</label>` or `aria-label="Badge text"`.

## Steps

1. Open each file listed and locate the line numbers from the table.
2. Apply the minimal attribute change or element swap.
3. Run `npx react-doctor@latest --scope changed`. All accessibility diagnostics listed above must disappear and the score must not regress.
4. Run `pnpm biome check` and `pnpm tsc --noEmit`.

## Boundaries

- Do NOT redesign the UI; only add labels, roles, and keyboard handlers.
- Do NOT change `onClick` behavior.
- For `no-static-element-interactions`, prefer converting to `<button type="button">` when styling allows; otherwise add `role="button" tabIndex={0}` and an `onKeyDown`.
- Keep existing class strings and Tailwind utilities.

## Verification

- **Mechanical**: `npx react-doctor@latest --scope changed` clears the listed a11y diagnostics and the score does not drop.
- **Mechanical**: `pnpm biome check` and `pnpm tsc --noEmit` pass.
- **Behavior check**: Use a screen reader or browser accessibility tree to verify all select, input, and icon-only controls now have accessible names.
- **Done when**: the rule diagnostics are gone and the build passes.
