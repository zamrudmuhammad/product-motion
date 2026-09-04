import { Plus } from "@phosphor-icons/react";
import {
	type CanvasDrag,
	CanvasItem,
	PlaceColumns,
	PlaceLanes,
} from "../canvas-engine";
import {
	getLayoutNode,
	isCardFooterItem,
	isCardPhotoOverlay,
	resolveCardTopCount,
	shouldShowBrandLogo,
} from "../layout/layout-items";
import {
	copyStyleToCss,
	formatCopyText,
	resolveButtonFill,
	resolveCopyStyle,
} from "../styling/copy-style";
import type {
	CopyItemId,
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
	TemplateProps,
} from "../types";
import { BrandMark } from "./BrandMark";
import { ClipartBadgeSlot } from "./ClipartBadge";
import { CtaChip } from "./CtaChip";
import { CustomImageNode } from "./CustomImageNode";
import { CustomTextNode } from "./CustomTextNode";
import { ProductInfoBlock } from "./ProductInfoBlock";
import type { MediaItemContext } from "./types";

/** `top` overlays the photo; `bottom` is the card footer. See isCardPhotoOverlay. */
export function splitCardItems(
	ids: LayoutItemId[],
	layout?: TemplateElementLayout,
) {
	const cut = resolveCardTopCount(ids, layout);
	const top: LayoutItemId[] = [];
	const bottom: LayoutItemId[] = [];
	ids.forEach((id, index) => {
		if (isCardPhotoOverlay(id, layout)) top.push(id);
		else if (isCardFooterItem(id, layout)) bottom.push(id);
		else if (index < cut) top.push(id);
		else bottom.push(id);
	});
	return { top, bottom };
}

/**
 * One reusable product-card SHAPE (photo + overlay items + footer items) —
 * not a mandatory wrapper. Compose it however many times a template needs
 * (1 for a hero, N for a grid). A template whose card looks nothing like
 * photo+footer should build its own shape from CanvasItem + canvas-elements
 * renderers instead of forcing it in here.
 */
export function ProductCardShell({
	item,
	itemIds,
	titleText = "",
	brandLogoImage,
	brandText,
	ctaText,
	layout,
	highlightedCopyId = null,
	onUpdateLayout,
	onUpdateProduct,
	products,
	drag,
	onSelect,
}: {
	item: ProductItemData;
	itemIds: LayoutItemId[];
	titleText?: string;
	brandLogoImage?: string;
	brandText?: string;
	ctaText?: string;
	layout?: TemplateElementLayout;
	highlightedCopyId?: CopyItemId | null;
	onUpdateLayout?: TemplateProps["onUpdateLayout"];
	onUpdateProduct?: TemplateProps["onUpdateProduct"];
	products?: ProductItemData[];
	drag?: CanvasDrag;
	onSelect?: (id: LayoutItemId) => void;
}) {
	const canvasDrag: CanvasDrag = drag ?? {
		enabled: false,
		draggingId: null,
		resizing: false,
		hotZone: null,
		hotCols: [],
		hotPlaceTarget: null,
		onItemPointerDown: () => {},
	};
	const { top, bottom } = splitCardItems(itemIds, layout);
	const cover = layout?.cardPreset !== "classic";
	const dragging = Boolean(canvasDrag.draggingId);
	const ctx: MediaItemContext = {
		titleText,
		brandText: brandText || "Logo",
		ctaText: ctaText ?? "",
		brandLogoImage,
		showBrandLogo: layout
			? shouldShowBrandLogo(layout)
			: Boolean(brandLogoImage),
		product: item,
		layout,
	};

	const renderCardItem = (id: LayoutItemId) => {
		if (id === "clipart_badge") {
			return <ClipartBadgeSlot product={item} layout={layout} />;
		}
		if (id === "title") {
			const copy = resolveCopyStyle("title", layout);
			const css = copyStyleToCss(
				copy.display === "button" || copy.color !== "#FFFFFF"
					? copy
					: { ...copy, color: "#111111" },
			);
			const label = formatCopyText(titleText, copy.textCase);
			if (copy.display === "button") {
				return (
					<span
						className="inline-flex rounded-full px-2 py-0.5"
						style={{ ...css, backgroundColor: resolveButtonFill(copy) }}
					>
						{label}
					</span>
				);
			}
			return (
				<span
					className="max-w-full min-w-0 whitespace-normal break-words"
					style={css}
				>
					{label}
				</span>
			);
		}
		if (id === "logo") return <BrandMark ctx={ctx} size="card" />;
		if (id === "product_info") {
			return <ProductInfoBlock product={item} tone="card" layout={layout} />;
		}
		if (id === "cta") {
			return ctaText ? (
				<CtaChip text={ctaText} tone="on-card" layout={layout} />
			) : (
				<button
					type="button"
					className="flex size-5 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-black"
					aria-label="Add to cart"
				>
					<Plus className="size-3" weight="bold" />
				</button>
			);
		}
		const node = getLayoutNode(layout, id);
		if (node?.kind === "text") {
			return (
				<CustomTextNode id={id} text={node.text || ""} layout={layout} onCard />
			);
		}
		if (node?.kind === "image") {
			return <CustomImageNode src={node.imageUrl} size="card" />;
		}
		return null;
	};

	const footerItem = (id: LayoutItemId) => (
		<CanvasItem
			key={id}
			id={id}
			drag={canvasDrag}
			layout={layout}
			onUpdateLayout={onUpdateLayout}
			onUpdateProduct={onUpdateProduct}
			products={products}
			highlightedCopyId={highlightedCopyId}
			onSelect={onSelect}
		>
			{renderCardItem(id)}
		</CanvasItem>
	);

	const footerShell = cover
		? "overflow-visible rounded-b-2xl bg-white px-3 py-2.5 text-left"
		: "mt-2 border-t border-neutral-100 pt-2 text-left";

	return (
		<div
			className={`relative flex aspect-[3/4] w-full flex-col overflow-visible rounded-2xl bg-white ${
				cover ? "" : "justify-between p-3"
			}`}
		>
			{/*
        CARD STACK — do not reorder or drop z-index.
        1. Photo (z-0) fills the media well; image is clipped, overlay is not.
        2. Overlay (z-20) = splitCardItems().top — logo, badge, custom nodes ON the photo.
        3. Footer = splitCardItems().bottom — below the photo, never under it.
        Classic vs Full only changes how the photo is cropped, not this order.
        Card overflow stays visible so edit chrome can sit above an item at the card edge.
      */}
			<div
				data-canvas-photo=""
				className={
					cover
						? "relative isolate min-h-0 flex-1 overflow-visible rounded-t-2xl bg-neutral-100"
						: "relative isolate flex min-h-0 flex-1 items-center justify-center overflow-visible p-1"
				}
			>
				<div
					className={
						cover
							? `absolute inset-0 z-0 overflow-hidden ${bottom.length > 0 ? "rounded-t-2xl" : "rounded-2xl"}`
							: "absolute inset-0 z-0 overflow-hidden"
					}
				>
					{item.image ? (
						<img
							src={item.image}
							alt={item.description}
							className={
								cover
									? "size-full object-cover"
									: "size-full object-contain p-1"
							}
						/>
					) : (
						<div className="flex size-full items-center justify-center rounded-lg bg-neutral-100 text-neutral-400">
							<span className="text-xs font-semibold">No Image</span>
						</div>
					)}
				</div>
				{(dragging || top.length > 0) && (
					<div
						className={`pointer-events-none absolute z-20 min-w-0 ${
							dragging ? "inset-0 p-2" : "inset-x-2 top-2"
						}`}
					>
						<PlaceLanes
							show={dragging}
							activeCols={canvasDrag.hotCols}
							lit={canvasDrag.hotPlaceTarget === "card_photo"}
							tone="light"
						/>
						<PlaceColumns
							ids={top}
							className="pointer-events-auto"
							layout={layout}
							render={(id) => (
								<CanvasItem
									key={id}
									id={id}
									drag={canvasDrag}
									layout={layout}
									onUpdateLayout={onUpdateLayout}
									onUpdateProduct={onUpdateProduct}
									products={products}
									highlightedCopyId={highlightedCopyId}
									onSelect={onSelect}
								>
									{renderCardItem(id)}
								</CanvasItem>
							)}
						/>
					</div>
				)}
			</div>

			{bottom.length > 0 || dragging ? (
				<div
					data-card-footer=""
					className={`relative z-10 min-h-10 shrink-0 ${footerShell}`}
				>
					<PlaceLanes
						show={dragging}
						activeCols={canvasDrag.hotCols}
						lit={canvasDrag.hotPlaceTarget === "card_footer"}
						tone="dark"
					/>
					<PlaceColumns
						ids={bottom}
						layout={layout}
						render={(id) => footerItem(id)}
					/>
				</div>
			) : (
				!cover && <div className="h-1" />
			)}
		</div>
	);
}
