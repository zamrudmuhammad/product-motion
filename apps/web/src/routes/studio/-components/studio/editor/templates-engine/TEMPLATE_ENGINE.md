# Templates Engine — Architecture Contract

Read this before adding, moving, or restructuring anything in this folder.
This file is the source of truth across agent sessions — do not rely on
chat history or memory to know these decisions, they live here.

> **Scope note for other agents**: this file covers `templates-engine/`
> ONLY — the visual/rendering engine (canvas-engine, canvas-elements,
> catalog templates, the pure `timeline/` time-math module, styling,
> layout data). Gotchas about the timeline *UI* (`editor/timeline/*.tsx`,
> `useTimelinePanel.ts`) or top-level editor state (`useEditorState.ts`) —
> a sibling folder, NOT inside `templates-engine/` — live in the root
> [`apps/web/AGENTS.md`](../../../../../../../AGENTS.md) under "Studio
> timeline & editor-state gotchas" instead. If you're about to add a
> gotcha here, check first whether the code it describes is actually
> inside `templates-engine/` — if not, it belongs in `AGENTS.md`.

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
   translate/rotate only. This only bans `scale()` for cross-template/
   cross-ratio card sizing — `zoneScaleStyle` (`canvas-engine/`) is a
   deliberate user-facing zone scale control and is exempt.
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
9. **Canvas-engine hit-testing is per-CARD, not per-template.** Multi-card
   templates (Shuffle One, Arc Carousel) render one `[data-canvas-center]` /
   `[data-canvas-photo]` / `[data-card-footer]` / `[data-canvas-item]` set
   PER PRODUCT, all transformed (translate/rotate/scale), all matching the
   same attribute selectors. A bare `querySelector` on one of those
   attributes silently returns the FIRST DOM match — often a transformed
   side card, not the one under the pointer — and still returns a valid,
   plausible-looking `DOMRect`: no error, no crash, just quietly wrong
   placement/stretch math (the Shuffle/Arc regression that Filmstrip never
   showed, because a single-card template can't trigger a ">1 card" bug).
   Any engine code that reads card geometry MUST resolve the card under the
   pointer first (`resolveCard(x, y)` in `useCanvasLayoutDrag.ts`) before
   querying inside it, and frozen rects must be keyed per card index + item
   id (`frozenRef.current.cards[i]`, `` `${cardIdx}:${id}` ``) — never a
   flat single rect or a flat id-only map. A `querySelector`-first read of
   a card-scoped attribute is a review red flag.
10. **Card-index resolution has exactly ONE implementation each direction —
    reuse it, never re-derive it.** `useCanvasLayoutDrag.ts` exposes
    `resolveCard(x, y): { el, index } | null` (pointer → card+index) and
    `cardIndexOf(el, cardEls?)` (element → card index). Every hit-test,
    drop-index, vertical-slot, swap-candidate, and frozen-rect lookup must
    call one of these two — never re-query
    `querySelectorAll("[data-canvas-center]")` + `indexOf`/`findIndex`
    locally. This was found duplicated across 5 call sites in one PR
    (`placeHitAtPoint`, `dropIndex`, `verticalSlotAt`, `swapCandidateAt`,
    `frozenRect`) — all agreed by luck, not by contract, so a future edit
    to one copy's fallback behavior (e.g. what happens when no card is
    under the pointer) could silently desync it from the other four. If a
    new engine feature needs "which card is this," add a call to
    `resolveCard`/`cardIndexOf`, don't write a 6th copy.
11. **A context-reading hook must be called from the component that actually
    renders at the target position — never hoisted into a wrapper's own
    render scope.** `useAdaptedColor`/`useBackgroundLuminance`
    (`BackgroundTone.tsx`) resolve to whichever `BackgroundToneProvider` is
    the nearest ANCESTOR of the calling component — that is fixed by where
    the component itself sits in the tree, not by what JSX it returns below.
    `ProductCardShell` used to compute `title`'s adapted color once in its
    own render body, then reuse that value inside both the overlay
    (`luminance={null}`) and footer (`luminance={1}`) branches it renders —
    so `title` always read the PAGE-level provider (its own parent),
    never the nested one it was supposedly inside. Every other card item
    (`ProductInfoBlock`, `BrandMark`, `CtaChip`, `CustomTextNode`) got this
    right by calling the hook inside their own component. Fix: extract a
    small subcomponent (`CardTitle`) that calls the hook itself, rendered at
    the actual JSX position — never precompute a context-derived value in a
    parent and pass it down across a provider boundary the parent itself
    introduces.
12. **Every canvas text renderer must use `whitespace-pre-line`, or a
    user's line breaks silently vanish.** `CanvasItemFrame.tsx`'s inline
    editor is a real `<textarea>` — Enter inserts a literal `\n` into
    `customTitleText`/`ctaText`/`customBrandText`/a custom text node's
    `text`. Every place that RENDERS one of those strings
    (`MediaZoneItem.tsx`, `ProductCardShell.tsx`'s `CardTitle`,
    `CustomTextNode.tsx`, `CtaChip.tsx`, `BrandMark.tsx`) must render with
    `whitespace-pre-line` (not `whitespace-normal`/the browser default,
    both of which COLLAPSE `\n` into a space with no visible error — the
    text just silently loses its line breaks). If you add a new renderer
    for one of these fields (or a new field that reuses
    `readEditableText`/`writeEditableText` in `CanvasItemFrame.tsx`), match
    this or multi-line input will look broken with no obvious cause.
    Same fields are ALSO editable from `LayoutOrganizer.tsx`'s
    `LayoutRowEditor` (the Layers/Timeline panel's inline row editor) — a
    completely separate `<input>`/`<textarea>` from `CanvasItemFrame.tsx`'s,
    reading/writing the same layout fields. Its `multiline` prop must stay
    OFF wherever the row's height is load-bearing (`TimelineZoneList.tsx`
    hard-codes `rowH` for `timeline-constants.ts`'s panel-height math) and
    can only be ON where the row can grow freely (`LayerRow.tsx`'s Layers
    panel, whose drag-reorder already measures each row's live
    `getBoundingClientRect()` instead of assuming a fixed height). Either
    variant's `<input>`/`<textarea>` MUST `stopPropagation()` on its own
    `onKeyDown` — the row `<div>` above it has its own `onKeyDown` for
    keyboard row-selection (Enter/Space), and without stopping propagation
    first, that outer handler's `preventDefault()` on Space silently blocks
    typing a space into the field, and on Enter blocks the newline from
    ever being inserted. `canvas-engine/CanvasItem.tsx`'s hit-target wrapper
    (`role="button"`, directly wrapping `CanvasItemFrame`) has the EXACT
    same Enter/Space-preventDefault pattern for keyboard selection on the
    canvas — `CanvasItemFrame.tsx`'s own textarea `onKeyDown` must
    `stopPropagation()` too, for the identical reason. Any FUTURE
    `role="button"` wrapper added around an editable text field needs the
    same check: does it own an Enter/Space keydown handler, and does the
    field inside it stop propagation before that handler ever sees the key.
13. **Before renaming, removing, or "consolidating away" any function
    exported from `index.ts`, grep the WHOLE repo for its name — not just
    inside this folder.** The barrel-export contract (see Folder map below)
    means external consumers are invisible if you only look at internal
    call sites: every internal caller can have already migrated to a new
    helper while an outside file still depends on the old one for a
    different purpose. Near-miss: `resolveButtonFill` (raw, non-adaptive)
    looked fully superseded by the new `adaptiveButtonFill` once all 4
    internal callers moved over — but `copy/CopyStyleToggles.tsx` (outside
    `templates-engine/`) still calls `resolveButtonFill` via the barrel, for
    a genuinely different job (previewing the raw auto-fill value in the
     style-editing UI, not the backdrop-adaptive color used in final
     render). `tsc` would have caught a deletion as a broken import, but
     only after the fact — grep first so a repo-wide consumer check happens
     before you touch the export, not as damage control after.
14. **"Never render outside the canvas" is already guaranteed ONE place,
    generically, for every item type/zone/template — `CanvasPreview.tsx`'s
    fixed-size `overflow-hidden` box (`width`/`height` set to
    `base.width`/`base.height`, wrapping `TemplateRenderer`). Do not
    re-solve this per-item or per-zone.** Real user report: a
    `clipart_badge` set to a huge `fontSize` grew tall enough to visually
    overlap the header zone — read at first as "escaped the canvas," but
    it never actually painted past that outer box (the screenshot showed
    it cleanly clipped at the canvas edge, not floating beyond it). Two
    rejected fixes, both wrong-scoped: (a) capping `fontSize` per item type
    in `resolveCopyStyle` — user wants full size freedom; (b) adding a
    SECOND, narrower `overflow-hidden` boundary around the card's photo
    overlay in `ProductCardShell.tsx` (`inset-2` instead of unbound
    `inset-x-2 top-2`) — this reduced legitimate in-canvas overlap, which
    the user explicitly said is fine ("tumpang tindih di dalam canvas itu
    wajar"). Verdict: overlap BETWEEN items inside the canvas is an
    accepted trade-off of size freedom; only escaping the canvas's own
    physical box is disallowed, and that's already covered generically —
    don't add another containment boundary unless a NEW, different
    mechanism is found that actually bypasses `CanvasPreview.tsx`'s box
    (transform-based escape, a portal, etc.) — verify that before assuming
    a per-zone/per-item fix is needed.
15. **A "fan card stage" (a stack of absolutely-positioned cards — arc fan,
    shuffle deck, promo belt) has ZERO intrinsic height on its own, since
    none of its children sit in normal flow. Never give that wrapper a
    guessed fixed px height (`h-[380px]`, `BELT_HEIGHT_PX`, ...) — use
    `useFanStageHeight` (`canvas-engine/fan-stage.ts`) instead.** It
    measures the `[data-canvas-center]` card's real rendered height live
    (via `ResizeObserver`, and a `MutationObserver` that re-attaches when
    the marker moves to a different card on product rotation), so the
    wrapper is always exactly as tall as what's actually on screen —
    correct across font/preset/aspect-ratio changes and `zoneScale` zoom,
    with zero extra per-card wiring beyond the `data-canvas-center`
    attribute every product_card template must already set (required by
    `useCanvasLayoutDrag`'s hit-testing — see gotcha in that file's
    docblock). A guessed constant WILL drift the moment the card's real
    size changes and nothing will tell you — it just shows up as dead
    space above/below the card, easy to misread as "the gap between zones
    is too wide" (real incident: `ArcCarouselCardPack`'s `h-[380px]` and
    `ShuffleOneCardPack`'s `h-[360px]` were both guessed and both wrong by
    ~50-80px). If your fan stage's cards are NOT `ProductCardShell`
    instances and so don't carry `data-canvas-center` (e.g.
    `PromoMarqueeCardPack`'s plain-`<img>` belt — deliberately has no
    copy items placed in it, see that file's own zone-emptiness comment),
    don't force the attribute onto them just to reuse the hook (it would
    also make hit-testing's `[data-canvas-center]` queries pick up a
    non-card element elsewhere in the tree) — instead measure your own
    "is this the centered one" element with a plain ref + `ResizeObserver`
    reading `offsetHeight`, same reasoning, just inlined (see
    `PromoMarqueeCardPack.tsx`'s `centerBeltRef`).
16. **The `product_card` zone's own wrapper div must carry an explicit
    `z-0`, and `header`/`footer`'s wrapper divs an explicit `z-10`
    (`CardPackChrome.tsx`) — do not remove these.** A flex ITEM with
    a non-`auto` `z-index` becomes its own stacking context per the
    flexbox spec, even without `position` set. Fan-stage templates give
    their individual cards a big internal `z-index` (Arc up to ~100,
    Shuffle up to ~30) purely to order card-over-card within their own
    fan/stack — WITHOUT `z-0` on the zone wrapper, that value has nothing
    containing it and leaks out to compare directly against header/footer
    siblings, letting a card visually cover a footer item (real report:
    the footer brand badge got tucked behind the product card). Any new
    fan-stage template that uses a big z-index for its own stacking is
    automatically safe as long as this zone-level container stays in
    place — don't reach for a per-card fix instead.
17. **`registry.ts` needs a `defaultLook` entry for EVERY template, not
    just `defaultSlots` — a template's own visual identity (copyStyles/
    cardPreset/zoneSpacing/zoneScale/clipartBadge/cardRect) has its
    own per-template memory too, and `defaultLook` is what a
    never-visited-this-session template falls back to.** Real user report:
    editing a badge's Position/Align on template B, then switching to
    template A or C (visited before or not), showed B's Position/style
    bleeding through instead of each template keeping its own look —
    because only `slots`/`nodes`/`layoutOrder`/`cardTopCount` used to be
    remembered per-template, while `copyStyles` etc lived directly on the
    single shared `layoutConfig` with no per-template memory at all. Full
    mechanism (session-only `snapshotByTemplate` map in
    `useEditorState.ts`, the field split between per-template vs.
    project-level content) is documented in the root `AGENTS.md` under
    "Studio timeline & editor-state gotchas" #3 — this entry here is just
    the template-authoring reminder: **every `defaultLook` object must set
    ALL SIX tracked fields explicitly, using `undefined` for any your
    template doesn't opinionate on** (see `TemplateMetadata`'s doc comment
    on `defaultLook` in `types.ts`). Omitting a key entirely (instead of
    setting it to `undefined`) means it silently keeps leaking through
    from whichever template the user was on before — object spread only
    overwrites keys that are PRESENT in the source object, `undefined`
    value included, so a missing key ≠ an explicit `undefined` value here.
Gotchas about the timeline UI, editor state, and the reset menu
(previously numbered #13-15 here) moved to the root `apps/web/AGENTS.md`
under "Studio timeline & editor-state gotchas" — that code lives in
`editor/timeline/*.tsx` and `useEditorState.ts`, siblings of this folder,
not inside it. See the scope note at the top of this file.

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
  interaction logic, no timing logic. Includes `BackgroundTone.tsx`
  (`BackgroundToneProvider` context + `useAdaptedColor` hook) — any card
  copy color that should stay readable on its actual backdrop reads through
  this hook, never a hand-rolled light/dark check. See Gotcha #11 for the
  one way to get this wrong.

- `timeline/` — pure time/motion math: `product-timing.ts`
  (`productSlotAt`, `holdSecs`, `xfadeSecs`, `TimingOverrides`,
  `maxEffectiveXfadeSec`, `XFADE_PRESETS_SEC`) and `motion/` barrel
  (`easings.ts`, `card-transition-presets.ts` — named exports only).
  No visual output, no DOM.

- `styling/` — pure visual formatting: `copy-style.ts`, `currency.ts`,
  `badge*.ts/tsx`, `tone.ts` (deterministic OKLab-based copy-contrast
  adaptation math powering `useAdaptedColor` — pure, no DOM, no state).
  No timing, no interaction.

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

- `backlog/` — finalized feature specs awaiting execution (one file per
  feature, user-approved). A file here is a CONTRACT, not a scratch
  idea: execute it as written or update it with the user first. Delete
  the file once the feature ships (the code + plan docs become the
  record).

## Adding a new template
1. Write `template-plans/<template-id>.md` first — concept, what's
   reused vs. template-specific, YAGNI cuts, folder placement, open
   decisions — and get it reviewed before writing code.
2. `catalog/<category>/template-name/defaults.ts` — colocated defaults for
   the template. Keep `slots` (structure), `look` (visual/layout defaults),
   and `content` (placeholder copy) together so a template's identity has one
   discoverable home. `content` is only a placeholder: it must not overwrite
   project-global text when the user switches templates.
3. `catalog/<category>/YourTemplate.tsx` — new component. Reuse
   `timeline/`, `styling/`, `layout/`, `canvas-engine/`, `canvas-elements/`
   for everything generic. Only write what's genuinely unique to this
   template's visual composition/animation.
4. **Card templates use `CardPackChrome`** (`canvas-elements/`) for
   the shared scaffold: root pointer handlers (click-to-deselect + drag
   plumbing), cursor-style injection, and the header/footer zones. Do
   NOT copy-paste that JSX into a new template — it was duplicated
   3× across ShuffleOne/ArcCarousel/Filmstrip before being extracted,
   and every engine feature (e.g. per-zone scale) had to be re-applied
   in every copy. A template renders its product_card body as the
   chrome's `children` (plus `cardZoneClassName` if its vertical
   padding differs from the default py-2). Only bypass the chrome if a
   template genuinely has no header/footer card layout at all.
5. `registry.ts` — add one entry with `lazy(() => import(...))`, AND wire the
   colocated defaults (`defaultSlots`, `defaultLook`, `defaultContent`) from
   `defaults.ts`. Keep the registry as the lookup/index, not a second source
   of literal defaults. The entry still needs both
   a `defaultSlots` object matching your template's own
   `DEFAULT_LAYOUT.slots` exactly AND a `defaultLook` object matching the
   rest of that `DEFAULT_LAYOUT` (`copyStyles`/`cardPreset`/`zoneSpacing`/
   `zoneScale`/`clipartBadge`/`cardRect` — set ALL SIX explicitly,
   `undefined` for whichever your template doesn't opinionate on, see
   gotcha #17 above). The registry may import `defaults.ts` because it has no
   component code, but must continue lazy-loading the renderer itself so the
   code split remains intact.
   This is what `handleSelectTemplate` (`useEditorState.ts`) uses to reset
   built-in item zones AND look when the user switches INTO your template
   for the first time this session — skip either and your template
   inherits whatever the previously-active template left behind. See the
   root AGENTS.md "Studio timeline & editor-state gotchas" #3.
6. New category only: add the value to `TemplateCategory` in `types.ts`
   first, matching the `catalog/` subfolder name exactly.
7. New MULTI-CARD template (renders more than one `[data-canvas-center]`
   at once, like Shuffle One / Arc Carousel) → re-verify drag placement
   per Gotcha #9 above. Do not assume a single-card template's passing
   test covers it — structurally it can't.

Never touch `TemplateRenderer.tsx`, `TemplateGrid`, or `useEditorState`
to register a template — if you find yourself needing to, something is
structured wrong.

## Verifying a canvas-engine change
`useCanvasLayoutDrag.ts` has zero automated test coverage — it is pure
pointer-driven DOM hit-testing, and no jsdom/pointer-capture harness exists
for it yet. `tsc`/Biome passing proves the change compiles and lints
clean; it proves nothing about hit-test correctness.

Before considering a `canvas-engine/` change done:
- Verify manually in the browser on at least ONE single-card template
  (e.g. Filmstrip) AND ONE multi-card template (Shuffle One or Arc
  Carousel).
- Every earlier per-card regression (Gotcha #9) shipped because it was
  verified only against whichever template was being worked on that
  session. A fix that only handles one frozen rect / one card scope is a
  template-shaped shortcut, not a generic engine fix — it will regress
  the untested template again. Multi-card verification is not optional
  even when the change "obviously" shouldn't affect card count.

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

- A SECOND gotcha-12 near-miss (an exported helper almost renamed/removed
  because its only visible callers were internal, while an outside file
  depended on it via the barrel) → only then narrow `index.ts` to
  export just the real public API (types, `registry.ts`, `TemplateRenderer`,
  render components, style options) and keep internal geometry/grid helpers
  out of the barrel. The first near-miss (`resolveButtonFill`) was caught by
  grep + `tsc` before shipping — a full barrel-narrowing migration (~31
  external consumer files) is itself a risky refactor, so it stays not-worth-it
  until the cheap discipline (gotcha #12) actually fails a second time.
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
