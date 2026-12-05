import { ArrowsHorizontal } from "@phosphor-icons/react";
import { type ReactNode, useRef, useState } from "react";
import { CanvasItemFrame } from "../../copy";
import {
	CARD_SCALE_ID,
	CELL_GAP_PCT,
	colIndexToXPct,
	FREE_GRID_COLS,
	FREE_GRID_MARGIN_PCT,
	type useCanvasLayoutDrag,
} from "../canvas-engine";
import type {
	FreeRect,
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../types";
import { MediaZoneItem } from "./MediaZoneItem";
import type { MediaItemContext } from "./types";

type CanvasDragState = ReturnType<typeof useCanvasLayoutDrag>;

const DEFAULT_FREE_RECT: FreeRect = { xPct: 10, yPct: 10, widthPct: 80 };
/** Shared across every template (none of them override `cardRect` in their own `DEFAULT_LAYOUT`) — `xPct` is derived from `widthPct` instead of a second hardcoded number so the Card is ALWAYS horizontally centered by construction, not just "happens to be centered" today. */
const DEFAULT_CARD_WIDTH_PCT = 62;
const DEFAULT_CARD_RECT: FreeRect = {
	xPct: (100 - DEFAULT_CARD_WIDTH_PCT) / 2,
	yPct: 32,
	widthPct: DEFAULT_CARD_WIDTH_PCT,
	heightPct: 56,
};
/** Card never renders smaller than this, on EITHER axis — see `sanitizeCardRect`. */
const MIN_CARD_DIMENSION_PCT = 30;

/**
 * Clamps every field of a `cardRect` on READ, not just width — a fixed bug
 * (`onCardPointerDown` used to measure its own tiny move-handle button
 * instead of the card, see its doc comment in useCanvasLayoutDrag.ts) could
 * have already committed and PERSISTED a `cardRect` with any combination of
 * a handle-sized width/height AND an xPct/yPct chosen to center THAT tiny
 * box — leaving the click/drag hit-target (this sanitized box) misaligned
 * from whatever the card's own `aspect-[3/4]` CSS visually overflows to
 * render at, which is exactly what made the card look present but totally
 * unclickable/undraggable. Clamping every field here means an already-
 * corrupted saved layout fully self-heals on next load, not just partially.
 */
function sanitizeCardRect(rect: FreeRect): FreeRect {
	const widthPct = Math.min(
		100,
		Math.max(MIN_CARD_DIMENSION_PCT, rect.widthPct),
	);
	const heightPct =
		rect.heightPct === undefined
			? undefined
			: Math.min(100, Math.max(MIN_CARD_DIMENSION_PCT, rect.heightPct));
	const xPct = Math.min(100 - widthPct, Math.max(0, rect.xPct));
	const yPct = Math.min(
		heightPct === undefined ? 100 : 100 - heightPct,
		Math.max(0, rect.yPct),
	);
	return { xPct, yPct, widthPct, heightPct };
}

/**
 * Shared scaffold for card templates — the free-position MAIN canvas surface
 * (title/logo/custom nodes, each positioned via its own `rect`) plus the
 * Card Pack mounted as ONE free-position addon (`layout.cardRect`), with its
 * own move handle. A template calls this ONCE and passes only its own
 * product_card body as `children` — the Card's INTERIOR (badge/product_info/
 * cta placement) is entirely `children`'s own business, unchanged from
 * before this rewrite (still the same `data-canvas-center`/`data-canvas-
 * photo`/`data-card-footer` contract the card-interior drag engine reads).
 *
 * Replaces the old fixed header/product_card/footer flex-stack (see plan
 * doc ~/.claude/plans/zazzy-waddling-summit.md, Fase 4) — there is no more
 * "zone" concept on this surface, only free `rect`s and a 4-column snap
 * guide shown while dragging one.
 */
export function CardPackChrome({
	canvas,
	layout,
	products,
	mediaCtx,
	freeItemIds,
	onUpdateLayout,
	onUpdateProduct,
	onSelect,
	highlightedCopyId,
	children,
}: {
	canvas: CanvasDragState;
	layout: TemplateElementLayout;
	products: ProductItemData[];
	mediaCtx: MediaItemContext;
	/** Every free (non-card) visible item id — see `visibleFreeItems`. */
	freeItemIds: LayoutItemId[];
	onUpdateLayout?: TemplateProps["onUpdateLayout"];
	onUpdateProduct?: TemplateProps["onUpdateProduct"];
	onSelect?: TemplateProps["onSelect"];
	highlightedCopyId?: TemplateProps["highlightedCopyId"];
	children: ReactNode;
}) {
	const cardRect = sanitizeCardRect(layout.cardRect ?? DEFAULT_CARD_RECT);
	const cardScale = layout.cardScale ?? 1;
	/**
	 * Local "is the Card as a whole selected" flag — separate from
	 * `onSelect`/`highlightedCopyId` (which key off a real `LayoutItemId`;
	 * the Card isn't one, it's not a `nodes` entry). Drives the blue
	 * selection ring so clicking/dragging the Card gives the same visual
	 * confirmation every other item already has.
	 */
	const [cardSelected, setCardSelected] = useState(false);
	const cardWrapperRef = useRef<HTMLDivElement>(null);
	return (
		<div
			ref={canvas.rootRef}
			data-canvas-root=""
			data-dragging={canvas.draggingId ? "" : undefined}
			onPointerMove={canvas.onRootPointerMove}
			onPointerUp={canvas.endDrag}
			onPointerCancel={canvas.endDrag}
			onPointerDown={(event) => {
				// Checked here (not onClick) because item selection sets pointer
				// capture on this same root, which retargets the later click event
				// to the root itself — this pointerdown fires before that capture
				// affects targeting, so event.target is still the real origin.
				if (event.button !== 0) return;
				if (
					(event.target as HTMLElement).closest(
						"[data-canvas-item], [data-canvas-hit], [data-card-root]",
					)
				)
					return;
				setCardSelected(false);
				onSelect?.(null);
			}}
			className="relative size-full overflow-hidden select-none"
		>
			<style>{`
        [data-canvas-root] [data-canvas-item],
        [data-canvas-root] [data-canvas-item] * { cursor: grab !important; }
        [data-canvas-root] [data-canvas-item] [data-resize] { cursor: ew-resize !important; }
        [data-canvas-root][data-dragging],
        [data-canvas-root][data-dragging] * { cursor: grabbing !important; }
      `}</style>
			{freeItemIds.map((id) => (
				<FreeCanvasItem
					key={id}
					id={id}
					rect={layout.nodes?.find((node) => node.id === id)?.rect}
					contentScale={
						layout.nodes?.find((node) => node.id === id)?.contentScale ?? 1
					}
					dragging={canvas.draggingId === id}
					scaling={canvas.scalingId === id}
					onPointerDown={canvas.onFreeItemPointerDown}
					onScalePointerDown={canvas.onContentScalePointerDown}
					layout={layout}
					onUpdateLayout={onUpdateLayout}
					onUpdateProduct={onUpdateProduct}
					products={products}
					highlightedCopyId={highlightedCopyId}
					onSelect={onSelect}
					// A node's `zone` value is still carried internally (see
					// `visibleFreeItems`'s doc comment) — reused here only to pick
					// MediaZoneItem's existing header-vs-footer text-size treatment,
					// so default templates keep looking the way they did before.
					size={
						layout.nodes?.find((node) => node.id === id)?.zone === "header"
							? "header"
							: "footer"
					}
					ctx={mediaCtx}
				/>
			))}
			{!layout.cardHidden && (
				<div
					ref={cardWrapperRef}
					data-card-root=""
					onPointerDown={(event) => {
						// Same rule as free items: the Card itself is draggable from
						// anywhere on its own body, EXCEPT where that would steal a
						// click/drag meant for an item INSIDE it (badge/product_info/
						// cta, reached via `children`, still `data-canvas-item`) or an
						// interactive control (a text input, a button in a popover).
						if (event.button !== 0) return;
						if (
							(event.target as HTMLElement).closest(
								"[data-canvas-item], [data-canvas-hit], button, input, textarea, select",
							)
						)
							return;
						setCardSelected(true);
						onSelect?.(null);
						canvas.onCardPointerDown(event, cardWrapperRef.current);
					}}
					// No selection outline: the Card's box (`cardRect`) is only ever a
					// DESIGN reference now — its own resize (`cardScale`) grows the
					// content in place without changing this box, so a box-shaped
					// outline drawn at `cardRect`'s own size would visibly stop
					// matching the card the moment it's scaled, which read as
					// broken/imprecise rather than as a deliberate design choice.
					// `cardSelected` is still tracked (drives the resize icon's
					// opacity below), just no longer rendered as a ring.
					className="group/card absolute touch-none"
					style={{
						left: `${cardRect.xPct}%`,
						top: `${cardRect.yPct}%`,
						width: `${cardRect.widthPct}%`,
						// Deliberately no explicit height: every template's card content
						// (`children`) computes ITS OWN height from this width via an
						// internal aspect-ratio (`ProductCardShell`'s `aspect-[3/4]`,
						// each stage's own auto-measured height) — forcing a separate
						// height here would either get silently ignored by that content
						// or fight it. A previous attempt tried to make height
						// independently resizable via a measure-then-`transform:
						// scale()` layer; it repeatedly broke (content collapsing to
						// zero width, selection outline detaching from the visible
						// card) because that content isn't designed to be measured or
						// stretched externally. `cardRect.heightPct` is kept in the
						// data model for backward compatibility but is no longer read
						// for rendering.
						zIndex: 10,
						cursor: canvas.draggingId ? undefined : "grab",
					}}
				>
					{/*
						`cardScale` scales this INNER wrapper only — NOT the outer
						`cardWrapperRef` box that carries position/outline/hit-area —
						same convention `FreeCanvasItem`'s own content-scale wrapper
						uses. Keeping the outer box's own layout size untouched by the
						transform is what makes this safe: no measuring of the scaled
						content is needed anywhere (the exact thing that broke 3 times
						in an earlier box-resize-via-transform attempt), the selection
						outline just stays honest about the box's own position/width,
						and the resize icon below (a sibling, not scaled) stays a
						constant size regardless of `cardScale`.
					*/}
					<div
						style={{
							transform: cardScale !== 1 ? `scale(${cardScale})` : undefined,
							transformOrigin: "center center",
						}}
					>
						{children}
					</div>
					{/*
						Resize icon — a round icon badge (same visual language as
						`FreeCanvasItem`'s own content-scale button) driving `cardScale`
						via `onCardScalePointerDown`, NOT a box-resize: dragging this
						grows/shrinks the whole card's content (photo, text, price,
						button) together, in place — it never touches `cardRect.width`.
						`stopPropagation` on pointerdown keeps this from also triggering
						the wrapper's own move handler above.

						`-bottom-6` (not `-bottom-2`) clears the card's own bottom edge
						ENTIRELY — verified via devtools that z-index/paint order was
						never actually wrong (the icon was always the topmost element
						at every point, confirmed with `elementFromPoint`); at `-bottom-2`
						the icon was just genuinely half-overlapping the card's white
						background, which read as "hidden behind the card" even though
						it wasn't. Moving it fully clear removes the illusion instead of
						fighting a stacking bug that doesn't exist.
					*/}
					<span
						data-card-resize="right"
						aria-hidden
						onPointerDown={(event) => {
							event.stopPropagation();
							canvas.onCardScalePointerDown(event, cardWrapperRef.current);
						}}
						className="absolute -bottom-6 left-1/2 z-50 -translate-x-1/2 touch-none"
						style={{ cursor: "nwse-resize" }}
					>
						<span
							className={`flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 shadow-sm transition-opacity ${
								cardSelected || canvas.scalingId === CARD_SCALE_ID
									? "opacity-100"
									: "opacity-0 group-hover/card:opacity-100"
							}`}
						>
							<ArrowsHorizontal
								weight="bold"
								className="pointer-events-none size-3 rotate-45 text-white"
							/>
						</span>
					</span>
				</div>
			)}
			<GridSnapGuide
				visible={canvas.isFreeDragging}
				activeCol={canvas.activeGridCol}
			/>
			<CenterSnapGuide visible={canvas.centerSnappedX} />
		</div>
	);
}

/** One free (non-card) item on the main canvas — positioned via its own `rect`, drag-started through `canvas.onFreeItemPointerDown`. Box resize is width-only (position-only per the brief — see plan doc); its CONTENT (font/image) additionally scales in place via `contentScale`/`onScalePointerDown`, a completely separate gesture — see `useCanvasLayoutDrag.ts`'s content-scale doc comment. */
function FreeCanvasItem({
	id,
	rect,
	contentScale,
	dragging,
	scaling,
	onPointerDown,
	onScalePointerDown,
	layout,
	onUpdateLayout,
	onUpdateProduct,
	products,
	highlightedCopyId,
	onSelect,
	size,
	ctx,
}: {
	id: LayoutItemId;
	rect: FreeRect | undefined;
	contentScale: number;
	dragging: boolean;
	scaling: boolean;
	onPointerDown: CanvasDragState["onFreeItemPointerDown"];
	onScalePointerDown: CanvasDragState["onContentScalePointerDown"];
	layout: TemplateElementLayout;
	onUpdateLayout?: TemplateProps["onUpdateLayout"];
	onUpdateProduct?: TemplateProps["onUpdateProduct"];
	products?: ProductItemData[];
	highlightedCopyId?: TemplateProps["highlightedCopyId"];
	onSelect?: TemplateProps["onSelect"];
	size: "header" | "footer";
	ctx: MediaItemContext;
}) {
	const box = rect ?? DEFAULT_FREE_RECT;
	return (
		<div
			data-canvas-item={id}
			onPointerDown={(event) => onPointerDown(event, id)}
			className="group/free absolute touch-none"
			style={{
				left: `${box.xPct}%`,
				top: `${box.yPct}%`,
				width: `${box.widthPct}%`,
				zIndex: 15,
				cursor: dragging ? "grabbing" : "grab",
			}}
		>
			{/*
				Resize handles — width only (no vertical/height resize; free
				items auto-size their height from content, matching the plan's
				"grid 4 kolom" being a column concept, not a 2D grid). Same
				`data-resize` contract `dragKind` (geometry.ts) already reads for
				the card-interior engine, reused here for the free-position one.
				A plain vertical grip BAR, not a diamond — this handle exists
				purely to extend the selection box's edge, so it reads as part of
				the selection UI rather than a separate decorative marker (the
				diamond shape used elsewhere in this codebase is the
				card-interior engine's own convention, deliberately left
				untouched — this free-position surface is its own thing).
			*/}
			<span
				data-resize="left"
				aria-hidden
				className="absolute -left-2 top-1/3 z-50 h-6 w-4 -translate-y-1/2"
				style={{ cursor: "ew-resize" }}
			>
				<span
					className={`pointer-events-none mx-auto block h-full w-2.5 rounded-full border-2 border-blue-400 bg-white transition-opacity ${
						dragging ? "opacity-100" : "opacity-0 group-hover/free:opacity-100"
					}`}
				/>
			</span>
			{/*
				Right grip bar is shorter and anchored higher (top-1/3 instead of
				top-42%) than the left one — the content-scale button lives just
				outside the bottom-right corner, and at h-8/top-42% this bar's own
				bottom edge reached down far enough to overlap it.
			*/}
			<span
				data-resize="right"
				aria-hidden
				className="absolute -right-2 top-1/3 z-50 h-6 w-4 -translate-y-1/2"
				style={{ cursor: "ew-resize" }}
			>
				<span
					className={`pointer-events-none mx-auto block h-full w-2.5 rounded-full border-2 border-blue-400 bg-white transition-opacity ${
						dragging ? "opacity-100" : "opacity-0 group-hover/free:opacity-100"
					}`}
				/>
			</span>
			{/*
				CONTENT-SCALE handle — a completely different gesture from the
				grip bars above: dragging this grows/shrinks the item's own
				font/image IN PLACE (`contentScale`, via `transform: scale()`
				below), it does NOT touch `rect` (the box's position/width) at
				all. Sits just outside the item's bottom-right corner (not flush
				inside it) so it never overlaps the item's own content; its
				two-way-arrow glyph is tilted 45° to still read as a scale
				gesture distinct from the grip bars' straight horizontal resize.
				No `data-resize` attribute — this does NOT go through
				`dragKind`, it calls `onScalePointerDown` directly with the
				item's own element (`closest("[data-canvas-item]")`, same
				"always measure the real element" convention as
				`onCardPointerDown`).
			*/}
			<span
				aria-hidden
				onPointerDown={(event) => {
					event.stopPropagation();
					const itemEl = (
						event.currentTarget as HTMLElement
					).closest<HTMLElement>("[data-canvas-item]");
					onScalePointerDown(event, id, itemEl);
				}}
				className="absolute -right-2 -bottom-2 z-40 touch-none"
				style={{ cursor: "nwse-resize" }}
			>
				<span
					className={`flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 shadow-sm transition-opacity ${
						dragging || scaling
							? "opacity-100"
							: "opacity-0 group-hover/free:opacity-100"
					}`}
				>
					<ArrowsHorizontal
						weight="bold"
						className="pointer-events-none size-3 rotate-45 text-white"
					/>
				</span>
			</span>
			<CanvasItemFrame
				itemId={id}
				layout={layout}
				fill
				onUpdateLayout={onUpdateLayout}
				onUpdateProduct={onUpdateProduct}
				products={products}
				highlightedCopyId={highlightedCopyId}
				onSelect={onSelect}
				textOverride={
					id === "title"
						? ctx.titleText
						: id === "cta"
							? ctx.ctaText
							: id === "logo"
								? ctx.brandText
								: undefined
				}
			>
				<div
					style={{
						transform:
							contentScale !== 1 ? `scale(${contentScale})` : undefined,
						transformOrigin: "center center",
					}}
				>
					<MediaZoneItem id={id} size={size} ctx={ctx} />
				</div>
			</CanvasItemFrame>
		</div>
	);
}

/**
 * Rounded CELL boxes for each of the main canvas's `FREE_GRID_COLS` snap
 * columns (not just thin guide lines). Shown for the WHOLE duration of a
 * free-position drag (`visible`), regardless of whether the pointer happens
 * to be close enough to a line to snap right now — the grid is a snap
 * HELPER (see `geometry.ts`'s `SNAP_THRESHOLD_PCT`), so hiding it whenever
 * the item isn't currently snapped would make it disappear for most of an
 * ordinary drag. Only the currently-snapped column (`activeCol`, `null`
 * when out of snap range) lights up; the rest stay dim as a passive
 * reference. Never shown during a card-interior drag. Cell LEFT/RIGHT edges
 * come from `colIndexToXPct` — the SAME function the actual snap math uses
 * — so the horizontal safe-area margin (`FREE_GRID_MARGIN_PCT`) and the
 * cells you see here can never drift apart. TOP/BOTTOM are inset by the same
 * margin (as a % of canvas height) purely visually — an item's Y position
 * itself doesn't snap to anything (rejected: a dense multi-row grid covering
 * the whole canvas read as clutter, not a useful guide — this stays a
 * column-only grid, Y is still free drag). `CELL_GAP_PCT` (imported from
 * `geometry.ts`, the same constant the actual snap math uses) is a
 * separate, smaller, purely cosmetic inset between adjacent cells.
 */
function GridSnapGuide({
	visible,
	activeCol,
}: {
	visible: boolean;
	activeCol: number | null;
}) {
	if (!visible) return null;
	const cols = Array.from({ length: FREE_GRID_COLS }, (_, i) => i);
	const top = FREE_GRID_MARGIN_PCT + CELL_GAP_PCT / 2;
	const bottom = 100 - FREE_GRID_MARGIN_PCT - CELL_GAP_PCT / 2;
	return (
		<div className="pointer-events-none absolute inset-0 z-40">
			{cols.map((c) => {
				const left = colIndexToXPct(c) + CELL_GAP_PCT / 2;
				const right = colIndexToXPct(c + 1) - CELL_GAP_PCT / 2;
				return (
					<span
						key={c}
						aria-hidden
						className={`absolute rounded-2xl border-2 ${
							c === activeCol
								? "border-sky-400 bg-sky-400/10"
								: "border-white/40"
						}`}
						style={{
							left: `${left}%`,
							width: `${right - left}%`,
							top: `${top}%`,
							height: `${bottom - top}%`,
						}}
					/>
				);
			})}
		</div>
	);
}

/**
 * A single vertical line down the canvas's own horizontal center (50%) —
 * appears only while a dragged free item/Card is actually snapped to it
 * (`canvas.centerSnappedX`, from `geometry.ts`'s `snapToCenterX`), same
 * "smart guide" convention as design tools like Figma. Independent of
 * `GridSnapGuide` — centering isn't a grid concept (with an even
 * `FREE_GRID_COLS`, the true center falls between two columns, not on one).
 */
function CenterSnapGuide({ visible }: { visible: boolean }) {
	if (!visible) return null;
	return (
		<div
			aria-hidden
			className="pointer-events-none absolute inset-y-0 z-40 w-px bg-pink-500"
			style={{ left: "50%" }}
		/>
	);
}
