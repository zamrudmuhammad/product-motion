# Templates Engine — Architecture Contract

Read this before adding, moving, or restructuring anything in this folder.
This file is the source of truth across agent sessions — do not rely on
chat history or memory to know these decisions, they live here.

## Mental model
A template = one visual composition (product-card layout + animation).
Everything else (drag, zones, timing, styling, data) is shared
infrastructure that templates consume, never reimplement.

## Visual & responsive rules — "Gotcha penting" (applies to every template)
Lessons confirmed with users across template iterations. Follow these
unless the user explicitly asks otherwise — each one was paid for by real
user feedback, so treat them as rules, not suggestions.

1. **Never size cards with `transform: scale(...)`.** A CSS scale on the
   card wrapper also scales its text, so fonts render bigger/smaller than
   the same card in other templates (user caught this: Arc Carousel's
   fonts looked bigger than Shuffle One's). Instead set the REAL width,
   e.g. `width: BASE_CARD_WIDTH * factor`, and keep the transform for
   translate/rotate only.
2. **Keep the card architecture uniform across templates.** Render through
   `ProductCardShell` with the standard copy items (`product_info`, `cta`,
   ...). Do NOT hide copy items in a template's default layout to fake a
   "clean" look — that changes the card and breaks the editing model.
3. **Fan/arc/cover-flow layouts: all cards SAME size by default.**
   Depth comes from opacity/brightness/z-index, not from shrinking side
   cards (`scaleDecay = 0`). Shrinking side cards is a deliberate user
   decision, not a default.
4. **Prefer 2D transforms for curved layouts** — `translate(x, y) rotate(θ)`.
   3D (`rotateY` / `translateZ` / `perspective`) was rejected on Arc
   Carousel because it read as "forced"; only use 3D after user confirms.
5. **Narrow ratios (e.g. 9:16) cannot fit 3+ same-size cards fully.**
   Side cards will clip at the canvas edge. That is a layout consequence,
   not a bug — do not "fix" it by silently shrinking cards.
6. **Per-template geometry tuning** (radius, spread, `cardScale`,
   `maxDiff`, ...) lives in `template-plans/<template-id>.md` and must
   stay in sync with the template code whenever constants change.
7. **Curved layouts must animate ALONG the curve.** For a circular/arc
   carousel, interpolate the angle θ (position on the arc) every frame so
   cards visibly travel along the arc: `progress → θ → (x, y, rotate)`.
   Interpolating x/y linearly and only arcing the resting pose reads as
   "forced" — the user's exact complaint on Arc Carousel ("masih bergerak
   biasa tapi dipaksakan arc").
8. **One source design + scaling for responsiveness.** Do not build a
   separate card layout per aspect ratio. Keep one source card and apply
   per-ratio scale/geometry constants (stored in the template plan).
   Ratios change size, never the card architecture.

## Folder map (why each bucket exists)

- `index.ts`, `types.ts`, `registry.ts`, `TemplateRenderer.tsx` — root only.
  These are the public contract. Nothing else belongs at root level.
  All external consumers (30+ files outside this folder) import ONLY via
  `index.ts`'s barrel exports — never reach into subfolders directly from
  outside `templates-engine/`. This is what makes internal reshuffling safe.

- `canvas-engine/` — drag/resize/placement interaction state machine
  (`useCanvasLayoutDrag`). Interaction logic only, no visual opinions.

- `canvas-elements/` — ready-made visual pieces (ProductCardShell, media
  items, etc.) templates can compose with. Visual building blocks, no
  interaction logic, no timing logic.

- `timeline/` — pure time/motion math: `product-timing.ts`
  (`productSlotAt`, `holdSecs`, `xfadeSecs`) and `motion.ts` (easing
  functions). No visual output, no DOM.

- `styling/` — pure visual formatting: `copy-style.ts`, `currency.ts`,
  `badge*.ts/tsx`. No timing, no interaction.

- `layout/` — zone/item structural data: `layout-items.ts`. Consumed by
  both `canvas-engine/` and `catalog/`.

- `data/` — `sample-products.ts` and any other fixture/demo data.

- `catalog/<category>/TemplateName.tsx` — one file per template, grouped
  by `category` (must match the `category` field you put in `registry.ts`
  — don't invent a folder name that doesn't exist as a category value).

- `template-plans/<template-id>.md` — one concept/design doc per new
  template, written and reviewed with the user BEFORE implementation.
  Lives here (not `docs/`) specifically so any agent working in this
  folder finds prior design decisions without being told where to look.
  Keep it after the template ships — it's the record of *why* the
  template looks/animates the way it does, not scratch notes to delete.

## Adding a new template
1. Write `template-plans/<template-id>.md` first — concept, what's
   reused vs. template-specific, YAGNI cuts, folder placement, open
   decisions — and get it reviewed before writing code.
2. `catalog/<category>/YourTemplate.tsx` — new component. Reuse
   `timeline/`, `styling/`, `layout/`, `canvas-engine/`, `canvas-elements/`
   for everything generic. Only write what's genuinely unique to this
   template's visual composition/animation.
3. `registry.ts` — add one entry with `lazy(() => import(...))`.
4. New category only: add the value to `TemplateCategory` in `types.ts`
   first, matching the `catalog/` subfolder name exactly.

Never touch `TemplateRenderer.tsx`, `TemplateGrid`, or `useEditorState`
to register a template — if you find yourself needing to, something is
structured wrong.

## YAGNI discipline — do not build these preemptively
- Don't extract a helper into a shared bucket until it has 2+ real
  consumers. One template's unique math (e.g. arc geometry) stays inside
  that template's file.
- Don't split a template into a per-template folder until its single
  file exceeds ~300 lines.
- Don't add configurable UI knobs (radius, angle, direction, etc.) for
  a template's geometry unless explicitly requested — hardcode sane
  constants like every existing template does.

## Scaling triggers — revisit ONLY when these are actually hit
Do not solve these in advance. They are not problems yet.

- `registry.ts` exceeds ~50 entries → stop hand-writing entries; switch to
  `import.meta.glob`-based auto-discovery per category folder.
- A single `catalog/<category>/` folder exceeds ~20 files → split that
  category into sub-categories.
- A template file exceeds ~300 lines → promote it to
  `catalog/<category>/template-name/` with its own sub-files (math
  helper, sub-components), keep `index.tsx` as the entry.

## Current categories in use
ecommerce, cards — see `registry.ts` for the authoritative list.
Categories are style/use-case buckets, not strictly business verticals
(`cards` is style-based). Adding a new category is fine; just make sure
the `catalog/` subfolder name matches the `category` value exactly, and
update the union in `types.ts`.
