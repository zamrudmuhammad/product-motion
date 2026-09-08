# Template Plan — Promo Marquee

Status: SHIPPED — implemented in `catalog/ecommerce/PromoMarqueeTemplate.tsx`,
registered in `registry.ts` (id `promo-marquee`). The template-switch
slot-safety fix (see "Cross-cutting fix" section) landed in
`layout-items.ts` (`applyTemplateDefaultSlots`) and `useEditorState.ts`
(`handleSelectTemplate`), and is now a required step for every future
template — see `TEMPLATE_ENGINE.md`'s "Adding a new template" step 4 and
the root `AGENTS.md` gotcha it points to.

## Reference
User-provided screenshot: light-blue vertical promo banner. Big campaign
headline ("brand") near the top, then a large "CLEARANCE SALE / UP TO 15% OFF /
MARKETPLACE EXCLUSIVE" hero text block dominating the upper half, then 3 product
photos side by side lower on the canvas, small brand logo/handle at the
bottom. Product identity in the screenshot is irrelevant — only the
**layout proportions and the idea of a moving product row** matter.

## Concept
A promo/discount banner template: a dominant headline+discount zone up top,
a horizontally auto-scrolling, looping row of product cards below it
(continuous right-to-left motion, not a per-product snap-and-hold like the
other templates), and a small footer.

## Proposed name
- **id**: `promo-marquee`
- **label**: "Promo Marquee"
- **category**: `ecommerce` (existing category — a discount/promo banner is
  an e-commerce use case; no new category value needed, per the engine's
  "don't add a category unless it's genuinely a new style bucket" rule).

## Zone allocation (why header is bigger — hardcoded per-template constants)
The engine has **no per-zone height/width-ratio field** today — zone box
size in `TemplateCardChrome` is plain flex layout, sized by its own content
(confirmed: no `flex-grow`/height-ratio constant exists in any current
template or in the chrome itself). "Header bigger than content/footer" is
achieved the same way every other template achieves its geometry: by what
we put inside the zone, not by a new layout primitive.

- **`header` zone** (dominant, ~55–60% of canvas height): campaign headline
  (`title` node, `customTitleText`, e.g. "CLEARANCE SALE") rendered at a
  large font size via this template's own `copyStyles.title` override, plus
  the discount text ("UP TO 15% OFF") as a second large line. Both are
  existing document-level fields (`customTitleText` / a second text node),
  not per-product data — same mechanism `title` already uses in the other
  3 templates, just given a hero-sized treatment no template has used yet.
- **`product_card` zone** (~30% of height): the current active product's
  name (`product_info` copy item, existing per-product data) sits directly
  above the scrolling belt, then the belt itself — a horizontally moving
  row of product cards.
- **`footer` zone** (~10–15%, smallest): brand mark / CTA, same as every
  other template's footer usage today (`brand_mark`, `cta`).

These proportions are **constants inside `PromoMarqueeTemplate.tsx`**
(padding/font-size choices), documented here per the "per-template geometry
tuning lives in the template plan" rule — not a new shared engine feature.
If a second template later needs the same "give me an explicit zone
height ratio" capability, THAT is the trigger to add a real
`zoneHeightRatio`-style field to `TemplateElementLayout` — not before
(YAGNI: don't build the shared abstraction for a single consumer).

## Card belt mechanics — reusing existing timing math, not inventing new
The engine's animation model is entirely `timeline/product-timing.ts`
(`productSlotAt`, `holdSecs`, `xfadeSecs`) — every existing template derives
its motion from per-product hold/transition seconds, never a raw
elapsed-time marquee speed constant. To stay consistent with that contract
(and with how the Timeline UI/duration controls already reason about "how
long is each product shown"), the belt reuses the exact same primitives
`FilmstripTemplate.tsx` already uses for its continuous slide:

1. `productSlotAt(activeProducts, durationSec, currentTimeSec, overrides)` →
   `{ index, phase, localT }` per frame (same call every template makes).
2. `smoothProgress = (index + (phase === "xfade" ? easing(localT) : 0)) % total`
   — a continuous float across the whole product sequence, exactly like
   Filmstrip's `smoothProgress` (`FilmstripTemplate.tsx` current pattern).
3. Render **N product cards side by side** (unlike Filmstrip's single hero
   photo) with `transform: translateX(${(smoothProgress - cardIdx) * stepPct}%)`
   per card — this is Shuffle One's "every card always mounted, position
   from a diff against smoothProgress" pattern, just applied on a single
   horizontal axis instead of an arc/fan.
4. **Seamless wrap**: append a clone of the first 2–3 products at the end of
   the rendered sequence (Filmstrip's existing boundary trick), so the belt
   never visibly "jumps" when it loops back to the first product.

This means: no new animation primitive, no raw px/sec speed constant, no
divergence from "product duration" as the thing that controls pacing —
speeding up/slowing down the belt is still just adjusting product
hold/transition seconds, same UI the user already has (Timeline panel,
Motion panel Duration presets).

Multi-card caveat (Gotcha #9/#10 in `TEMPLATE_ENGINE.md`): since this
renders more than one `[data-canvas-center]`/`[data-canvas-photo]` set at
once, exactly one card must be marked as the hit-testable "active" card
(same `data-canvas-center={isCenter ? "" : undefined}` pattern Shuffle One
uses), and any geometry read must go through `resolveCard`/`cardIndexOf` —
never a bare `querySelector`. "Active" card = whichever card is currently
most centered/frontmost in the belt (same `diff` used for position math
already tells you this).

## Reused building blocks (nothing template-specific reinvented)
- `TemplateCardChrome` (`canvas-elements/`) — root scaffold, header/footer
  zones, pointer/drag plumbing. Confirmed it does NOT assume a single
  card — it just renders whatever `children` the template gives it inside
  the `product_card` zone, so the multi-card belt goes there.
- `productSlotAt` / `holdSecs` / `xfadeSecs` (`timeline/product-timing.ts`).
- `title` node + `customTitleText` (existing document-level headline field)
  for the campaign headline; a second header text line for the discount
  copy (see Open Decision 1 below for how that second line is modeled).
- `product_info` copy item for the per-product name shown above the belt.
- `resolveCard` / `cardIndexOf` (`canvas-engine/useCanvasLayoutDrag.ts`) for
  hit-testing, per Gotcha #9/#10.
- `useAdaptedColor` / `BackgroundToneProvider` for text-on-background
  contrast, called from the actual rendering component per Gotcha #11 (not
  hoisted into a wrapper).

## Resolved decisions (final — confirmed with user)
1. **Headline + discount text**: ONE field, `customTitleText`, multi-line
   (e.g. `"CLEARANCE SALE\nUP TO 15% OFF"`), rendered with line breaks. No
   new `TemplateElementLayout` field. "Signature" is NOT a custom font
   family — the app only has DM Sans loaded today (confirmed: no other
   `COPY_FONT_OPTIONS` entry is backed by an actual loaded webfont) and no
   new font is being introduced for this template. "Signature" means this
   template's own `DEFAULT_LAYOUT.copyStyles.title` default is simply
   bigger/bolder/uppercase than the other templates' `title` default — a
   per-template default STYLE VALUE using the existing `CopyStyle`
   mechanism, nothing structurally new.
2. **`product_info` (active product's name) sits in the `header` zone**,
   directly below the headline+discount block — i.e.
   `slots.product_info = "header"` in this template's `DEFAULT_LAYOUT`
   (not in `product_card` zone as an earlier draft of this doc assumed).
   Visual stack top→bottom, all inside `header`: headline+discount text →
   active product name → (then, in the `product_card` zone below) the
   3-card belt.
3. **Belt**: exactly 3 cards visible at all times, side by side, ALL from
   the product list (looping through `activeProducts` via `productSlotAt`
   same as every other template). The CENTER card renders slightly larger
   (`transform: scale(...)` on that one card only — fine per Gotcha #3's
   carve-out, since the user explicitly asked for this, it's not a
   silent default) than the two flanking cards. Cards are **photo-only**
   (no name/price text on the card itself — that's already covered by the
   header's `product_info` line per decision 2).
4. **Direction**: continuous right-to-left, looping, no ping-pong/reverse.

## Cross-cutting fix included in this work: template-switch slot safety
Independent of Promo Marquee's own visuals, research surfaced a real,
pre-existing gap: `handleSelectTemplate` (`useEditorState.ts:333-338`)
switches `activeTemplateId` and duration, but never touches `layoutConfig`
— so `slots` (per-item zone assignment) silently carries over from
whichever template was active before, even into a template whose zone set
wasn't designed for that placement. Each template already defines its own
`DEFAULT_LAYOUT.slots` constant, but it's currently only used as a React
default-prop fallback that never fires in the live editor (the prop is
always populated) — effectively dead data.

**Fix (confirmed with user): on template switch, reset ONLY `slots` to the
new template's own `DEFAULT_LAYOUT.slots`; leave everything else the user
already customized untouched** (`customTitleText`, per-product
headline/description/price, `copyStyles`, background, clipart badge,
etc.). This directly benefits Promo Marquee (guarantees `product_info`
lands in `header` as designed, immune to whatever the previously-active
template had it set to) and retroactively fixes the same latent risk for
Shuffle One / Arc Carousel / Filmstrip, using data that already exists in
each template file — no new per-template authoring burden.

Implementation shape: each template's `DEFAULT_LAYOUT` constant needs to be
reachable from `handleSelectTemplate` without importing every template
component into `useEditorState.ts` (that would defeat the `lazy()` code
splitting in `registry.ts`). Plan: export each template's default `slots`
value as a small plain object from a place `registry.ts` can reference
statically (not through the lazy-loaded component), and add it to each
`registry.ts` entry (e.g. `defaultSlots`). `handleSelectTemplate` reads
`TEMPLATE_REGISTRY[templateId]?.defaultSlots` and merges it into
`layoutConfig.slots` on switch. Kept minimal: only `slots` moves into the
registry-level metadata; every other `DEFAULT_LAYOUT` field stays exactly
where it is (a local constant / default prop inside the template file),
since nothing else needs to survive a switch.

## YAGNI cuts for v1
- No configurable zone-ratio UI knob — hardcoded constants in the template
  file, per the engine's existing "hardcode sane constants" convention.
- No new shared "marquee" abstraction in `canvas-engine`/`timeline` — this
  stays a single template's composition of existing primitives until a
  second template needs the same belt mechanic.
- No ping-pong/reverse direction option.
- No new font loading/`@font-face`/Fontsource package — "signature" is a
  style-default difference only, using the one font already loaded.
- Template-switch fix touches ONLY `slots` — not a general "reset
  everything to template defaults" feature (that would discard user work
  on every switch, which is not what was asked for).
