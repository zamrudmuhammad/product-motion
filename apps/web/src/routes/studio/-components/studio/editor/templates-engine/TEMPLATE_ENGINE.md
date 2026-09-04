# Templates Engine — Architecture Contract

Read this before adding, moving, or restructuring anything in this folder.
This file is the source of truth across agent sessions — do not rely on
chat history or memory to know these decisions, they live here.

## Mental model
A template = one visual composition (product-card layout + animation).
Everything else (drag, zones, timing, styling, data) is shared
infrastructure that templates consume, never reimplement.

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
ecommerce, fashion, social, minimal, cinematic, cards — see `registry.ts`
for the authoritative list. Categories are style/use-case buckets, not
strictly business verticals (`minimal` and `cards` are style-based).
Adding a new category is fine; just make sure the `catalog/` subfolder
name matches the `category` value exactly, and update the union in
`types.ts`.
