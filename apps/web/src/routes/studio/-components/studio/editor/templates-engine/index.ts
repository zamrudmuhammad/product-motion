/**
 * Templates Engine — shared foundation for every product-show template.
 *
 * Two things live here so templates don't duplicate them:
 *   - `canvas-engine/`   — the drag/resize/placement interaction (useCanvasLayoutDrag,
 *                          CanvasItem, PlaceColumns/PlaceLanes, grid math). Works on
 *                          TemplateElementLayout + a DOM data-attribute contract
 *                          (data-canvas-zone="header"|"footer"|"product_card",
 *                          data-canvas-item, data-canvas-center, data-card-footer,
 *                          data-canvas-photo, data-resize). Any template that renders
 *                          its zones through this contract gets full editability for
 *                          free, and inherits future engine upgrades automatically.
 *   - `canvas-elements/` — reusable content-slot renderers (title/logo/cta/text/image/
 *                          badge) driven by CopyStyle, plus `ProductCardShell`, one
 *                          ready-made card preset (photo + overlay + footer).
 *
 * What is NOT here on purpose — write it per-template instead:
 *   - How products/cards are composed inside the `product_card` zone (1 hero, N-grid,
 *     3D stack, fan carousel, list, ...) and any transition/animation between them.
 *     This varies too much across templates to abstract from one example — see
 *     ShuffleOneTemplate.tsx for the reference implementation (stack transform loop).
 *   - `ProductCardShell` is one card SHAPE, not a mandatory wrapper. A template whose
 *     card looks nothing like photo+footer (e.g. an info-row card with a thumbnail,
 *     two text columns, and action buttons) composes its own shape from CanvasItem +
 *     the canvas-elements renderers instead of forcing it into ProductCardShell.
 *   - Freeform positioning (e.g. draggable hotspot dots at arbitrary x/y on a photo,
 *     dynamic count) is a DIFFERENT interaction model from the grid engine here. Do
 *     not bolt it onto useCanvasLayoutDrag — it needs its own sibling engine once
 *     that template gets built.
 *
 * Adding a new template: build its zones with CanvasItem/PlaceColumns/MediaZoneItem,
 * call useCanvasLayoutDrag() for its layout, write its own composition/animation, then
 * register `{ id, metadata, Component }` in registry.ts. That's the only file a new
 * template needs to touch to plug itself in.
 *
 * Adding a new engine capability (snapping, multi-select, keyboard nudge, a new slot
 * kind, ...): put it in canvas-engine/ or canvas-elements/, not inside a template
 * file — every template that already uses this contract inherits it automatically.
 */

export * from "./badge";
export * from "./badge-helpers";
export * from "./badge-shapes";
export * from "./canvas-elements";
export * from "./canvas-engine";
export * from "./copy-style";
export * from "./currency";
export * from "./layout-items";
export * from "./product-timing";
export * from "./registry";
export * from "./sample-products";
export { TemplateRenderer } from "./TemplateRenderer";
export * from "./types";
