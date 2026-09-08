# Root font-size drift: why the same UI renders differently per browser

**Symptom:** Identical code, identical CSS, but spacing/icon-size/padding looks
"cramped" or "off" in one browser (e.g. a user's everyday Chrome profile) and
fine in another (e.g. an embedded/preview Chromium, or a fresh browser
profile) — even after a hard refresh and confirming zoom is 100%.

**Root cause:** Tailwind (and most utility CSS) expresses spacing, sizing,
radius, and most other utilities in `rem`, not `px`:

- `p-3`, `gap-2`, `size-6`, `rounded-md`, `text-sm`, `w-4`, `h-4`, `shadow-*` — all `rem`-based.
- `1rem` = the computed `font-size` of the `<html>` element.

If nothing in your CSS sets `html { font-size }` explicitly, the browser
supplies its own default — normally `16px`, but this is a **user-controlled
accessibility setting** (Chrome: `chrome://settings/fonts` → "Font size"), not
a web standard the browser guarantees. Any visitor who has bumped that
setting (common for readability) silently gets `1rem` = 18px, 20px, 24px,
etc. Every `rem`-based utility across your *entire app* scales by that same
ratio — spacing, icon sizes, radii, borders defined in rem — while anything
pinned to raw `px` (arbitrary values like `text-[11px]`, inline `style`
px values, SVG viewBoxes) does **not** scale. The result: proportions between
"rem stuff" and "px stuff" drift, and it looks broken even though no CSS rule
is actually wrong.

This is exactly why an embedded/preview browser (its own Chromium profile,
factory-default font-size settings) can look "correct" while a developer's or
user's personal daily-driver Chrome (which may have an adjusted font-size
setting from months/years ago) looks subtly cramped or oversized — with no
code difference between the two at all.

**How to diagnose it (don't guess — measure):**

1. Open DevTools on the browser that looks "wrong" → Elements → select the
   affected element → check the box-model padding/margin numbers.
2. Compare against the intended value (e.g. Tailwind `p-3` should be exactly
   `12px`). If the measured value is a clean multiple of the intended one
   (e.g. `15px` instead of `12px` = 1.25×), that ratio **is** the browser's
   root font-size ratio (16px × 1.25 = 20px root font-size).
3. Confirm by checking a second rem-based property (e.g. `py-1` should be
   `4px`) — it should scale by the exact same ratio. If it does, this is the
   cause; if not, keep looking (real CSS bug, cache, or a viewport/zoom issue
   instead).

**The fix — pin the rem base globally, once:**

```css
/* In your global stylesheet, before/alongside your Tailwind import */
html {
  font-size: 16px;
}
```

This makes `1rem` a fixed, deterministic `16px` everywhere, regardless of any
browser's or OS's font-size/accessibility preference. Every rem-based utility
in the app becomes consistent across every browser, browser profile, and
embedded webview — not just the one component you were debugging. This is a
one-line, whole-app fix; you do not need to touch individual components.

**Trade-off to know about:** pinning the rem base means the app's UI no
longer grows when a user increases their browser's font-size accessibility
setting (rem-based `<p>`/`<span>` text included, unless it's set in raw
`px`). For most marketing/content sites you may prefer to respect that
setting. For pixel-precise tools — design/video editors, canvases, drag
handles, timelines — deterministic rendering across every browser is usually
far more valuable than that one accessibility axis, since inconsistent
internal proportions break precision UI far more than a fixed text scale
inconveniences low-vision users (who can still use OS-level/browser page zoom,
which scales `px` too, unlike the font-size setting).

**Portable checklist for a new project:**

- [ ] Add `html { font-size: 16px; }` to the global stylesheet, as early as
      possible (before component styles import).
- [ ] If you ever see a "layout looks different per browser/machine" report
      that survives a hard refresh and isn't page zoom, check root font-size
      ratio first — it's now a 2-minute diagnosis instead of a rabbit hole.
