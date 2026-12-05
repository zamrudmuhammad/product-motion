import { Gear, PencilSimple } from "@phosphor-icons/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type {
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../templates-engine";
import {
	copyFlexJustify,
	copyStyleToCss,
	getLayoutNode,
	patchLayoutNode,
	resolveCopyStyle,
} from "../templates-engine";
import { markTemplateContentEdited } from "../templates-engine/content";
import { CopyStylePopover } from "./CopyStylePopover";
import { configKind } from "./canvas-item-helpers";

function isHighlighted(
	itemId: LayoutItemId,
	highlightedCopyId?: string | null,
) {
	if (!highlightedCopyId) return false;
	if (itemId === highlightedCopyId) return true;
	return (
		itemId === "product_info" &&
		(highlightedCopyId === "product_headline" ||
			highlightedCopyId === "product_desc" ||
			highlightedCopyId === "product_price")
	);
}

function readEditableText(
	itemId: LayoutItemId,
	layout: TemplateElementLayout,
): string | null {
	if (itemId === "title") return layout.customTitleText ?? "";
	if (itemId === "cta") return layout.ctaText ?? "";
	if (itemId === "logo") return layout.customBrandText ?? "";
	const node = getLayoutNode(layout, itemId);
	if (node?.kind === "text") return node.text ?? "";
	return null;
}

function writeEditableText(
	itemId: LayoutItemId,
	layout: TemplateElementLayout,
	value: string,
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void,
) {
	if (itemId === "title")
		onUpdateLayout({
			customTitleText: value,
			contentOrigins: markTemplateContentEdited(layout.contentOrigins, "title"),
		});
	else if (itemId === "cta")
		onUpdateLayout({
			ctaText: value,
			contentOrigins: markTemplateContentEdited(layout.contentOrigins, "cta"),
		});
	else if (itemId === "logo")
		onUpdateLayout({
			customBrandText: value,
			brandMarkMode: "text",
			contentOrigins: markTemplateContentEdited(layout.contentOrigins, "brand"),
		});
	else onUpdateLayout(patchLayoutNode(layout, itemId, { text: value }));
}

const CHROME_BTN =
	"inline-flex size-5 items-center justify-center bg-blue-400 text-white transition-colors hover:bg-blue-600";

export function CanvasItemFrame({
	itemId,
	layout,
	onUpdateLayout,
	onUpdateProduct: _onUpdateProduct,
	products: _products,
	highlightedCopyId,
	onSelect,
	fill = false,
	quiet = false,
	textOverride,
	children,
}: {
	itemId: LayoutItemId;
	layout?: TemplateElementLayout;
	onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct?: (id: string, patch: Partial<ProductItemData>) => void;
	products?: ProductItemData[];
	highlightedCopyId?: string | null;
	onSelect?: (itemId: LayoutItemId) => void;
	fill?: boolean;
	quiet?: boolean;
	/** Effective template text shown on canvas, used when a placeholder is not persisted. */
	textOverride?: string;
	children: ReactNode;
}) {
	const gearRef = useRef<HTMLButtonElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const [open, setOpen] = useState(false);
	const [editing, setEditing] = useState(false);
	const kind = configKind(itemId, layout);
	const active = isHighlighted(itemId, highlightedCopyId);
	const lit = !quiet && (open || editing || active);
	const canEdit = Boolean(onUpdateLayout) && Boolean(layout);
	const textValue =
		textOverride ?? (layout ? readEditableText(itemId, layout) : null);
	const chromeShow = `${lit ? "opacity-100" : "opacity-0 group-hover/hit:opacity-100"} ${quiet ? "!opacity-0" : ""}`;

	const chromeMin =
		canEdit && !fill ? (textValue !== null ? "min-w-10" : "min-w-5") : "";
	const styleId = itemId === "product_info" ? "product_headline" : itemId;
	const justify = copyFlexJustify(
		layout ? resolveCopyStyle(styleId, layout).align : "left",
	);

	useEffect(() => {
		if (editing) inputRef.current?.focus();
	}, [editing]);

	return (
		<div
			className={`relative box-border p-1.5 ${
				fill
					? `flex w-full min-w-0 ${justify}`
					: `inline-flex max-w-full min-w-0 shrink-0 ${chromeMin} ${justify}`
			}`}
		>
			{editing && layout && onUpdateLayout && textValue !== null ? (
				<textarea
					value={textValue}
					onPointerDown={(event) => event.stopPropagation()}
					onChange={(event) =>
						writeEditableText(
							itemId,
							layout,
							event.target.value,
							onUpdateLayout,
						)
					}
					onBlur={() => setEditing(false)}
					onKeyDown={(event) => {
						// CanvasItem.tsx's hit-target wrapper has its own onKeyDown
						// that preventDefaults Enter/Space for keyboard selection —
						// without stopping propagation here first, that swallows
						// the newline (and the space character) before the browser
						// ever gets to act on it. Escape still exits edit mode.
						event.stopPropagation();
						if (event.key === "Escape") event.currentTarget.blur();
					}}
					ref={inputRef}
					aria-label="Edit text"
					rows={1}
					className={
						fill
							? "field-sizing-content w-full min-w-0 resize-none bg-transparent p-0 leading-none outline-none"
							: "field-sizing-content w-auto min-w-[2ch] max-w-full resize-none bg-transparent p-0 leading-none outline-none"
					}
					style={copyStyleToCss(resolveCopyStyle(itemId, layout))}
				/>
			) : (
				children
			)}
			<span
				className={`pointer-events-none absolute inset-0 rounded-b-md border-x-2 border-b-2 border-t-0 border-blue-400 ${chromeShow}`}
			/>
			{canEdit && (
				<>
					<div
						className={`absolute inset-x-0 bottom-full z-20 flex h-5 justify-center overflow-hidden rounded-t-sm bg-blue-400 ${chromeShow}`}
					>
						{textValue !== null && (
							<button
								type="button"
								onPointerDown={(event) => event.stopPropagation()}
								onClick={(event) => {
									event.stopPropagation();
									onSelect?.(itemId);
									setOpen(false);
									if (itemId === "logo")
										onUpdateLayout?.({ brandMarkMode: "text" });
									setEditing((prev) => !prev);
								}}
								className={`${CHROME_BTN} rounded-none`}
								aria-label="Edit text"
							>
								<PencilSimple className="size-3" weight="bold" />
							</button>
						)}
						{/*
							Only rendered for kinds where the gear does something the
							main right panel's Properties tab (auto-opened on select,
							see `RightPanel.tsx`) doesn't already cover: "copy" opens
							`CopyStylePopover` (a distinct UI), "image" triggers the
							file picker (an action, not a panel). Every other kind
							(logo, product_info, badge) used to open a `PropertiesPanel`
							popover here that was IDENTICAL to what the right panel now
							shows automatically on select — a genuine duplicate, removed
							rather than kept as a redundant second way to see the same
							thing.
						*/}
						{(kind === "copy" || kind === "image") && (
							<button
								ref={gearRef}
								type="button"
								onPointerDown={(event) => event.stopPropagation()}
								onClick={(event) => {
									event.stopPropagation();
									onSelect?.(itemId);
									setEditing(false);
									if (kind === "image") {
										fileRef.current?.click();
										return;
									}
									setOpen((prev) => !prev);
								}}
								className={`${CHROME_BTN} rounded-none`}
								aria-label="Configure item"
							>
								<Gear className="size-3" weight="bold" />
							</button>
						)}
					</div>
					{kind === "image" && (
						<input
							ref={fileRef}
							type="file"
							accept="image/*"
							className="hidden"
							onChange={(event) => {
								const file = event.target.files?.[0];
								if (!file || !layout || !onUpdateLayout) return;
								const reader = new FileReader();
								reader.onload = (load) => {
									onUpdateLayout(
										patchLayoutNode(layout, itemId, {
											imageUrl: load.target?.result as string,
										}),
									);
								};
								reader.readAsDataURL(file);
								event.target.value = "";
							}}
						/>
					)}
					{open &&
						gearRef.current &&
						layout &&
						onUpdateLayout &&
						kind === "copy" && (
							<CopyStylePopover
								itemId={itemId}
								layoutConfig={layout}
								onUpdateLayout={onUpdateLayout}
								anchor={gearRef.current}
								onClose={() => setOpen(false)}
								preferRight
							/>
						)}
				</>
			)}
		</div>
	);
}
