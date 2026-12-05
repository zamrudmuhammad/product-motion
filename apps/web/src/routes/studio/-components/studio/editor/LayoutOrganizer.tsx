import {
	Gear,
	Image as ImageIcon,
	PencilSimple,
	SlidersHorizontal,
} from "@phosphor-icons/react";
import {
	type Dispatch,
	type RefObject,
	type SetStateAction,
	useRef,
} from "react";
import { AccordionSection } from "../common/AccordionSection";
import { NumberSlider } from "../common/NumberSlider";
import { CopyStyleTrigger, SidePopover } from "./copy";
import { PropertiesPanel } from "./right-panel/properties";
import type {
	CardPreset,
	CopyItemId,
	LayoutItemId,
	LayoutNodeKind,
	ProductItemData,
	TemplateElementLayout,
} from "./templates-engine";
import {
	CARD_PRESET_OPTIONS,
	DEFAULT_CARD_RADIUS_PX,
	getLayoutNode,
	patchLayoutNode,
} from "./templates-engine";
import { markTemplateContentEdited } from "./templates-engine/content";

export function LayoutOrganizer({
	layoutConfig,
	onUpdateLayout,
	standalone = false,
}: {
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onHighlightCopy?: (id: CopyItemId | null) => void;
	scrollRef?: RefObject<HTMLDivElement | null>;
	gutterRef?: RefObject<HTMLDivElement | null>;
	standalone?: boolean;
}) {
	const controls = (
		<div className="space-y-1.5">
			<div className="flex items-center justify-between gap-2">
				<span className="shrink-0 text-[11px] font-medium text-foreground">
					Card
				</span>
				<div className="flex shrink-0 rounded-lg border border-border/60 bg-muted/80 p-0.5">
					{CARD_PRESET_OPTIONS.map((preset) => (
						<CardPresetButton
							key={preset.id}
							preset={preset.id}
							label={preset.label}
							activePreset={layoutConfig.cardPreset || "full_gap"}
							onSelect={onUpdateLayout}
						/>
					))}
				</div>
			</div>
			<div className="flex items-center justify-between gap-2">
				<span className="shrink-0 text-[11px] font-medium text-foreground">
					Spacing
				</span>
				<div className="flex shrink-0 rounded-lg border border-border/60 bg-muted/80 p-0.5">
					<button
						type="button"
						onClick={() => onUpdateLayout({ zoneSpacing: "spread" })}
						className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
							(layoutConfig.zoneSpacing || "compact") === "spread"
								? "bg-white text-foreground shadow-xs"
								: "text-muted-foreground hover:text-foreground"
						}`}
					>
						Spread
					</button>
					<button
						type="button"
						onClick={() => onUpdateLayout({ zoneSpacing: "compact" })}
						className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
							(layoutConfig.zoneSpacing || "compact") === "compact"
								? "bg-white text-foreground shadow-xs"
								: "text-muted-foreground hover:text-foreground"
						}`}
					>
						Compact
					</button>
				</div>
			</div>
			<NumberSlider
				label="Radius"
				value={layoutConfig.cardRadius ?? DEFAULT_CARD_RADIUS_PX}
				steps={[2, 4, 8, 16, 32, 40]}
				format={(v) => `${v}px`}
				onChange={(cardRadius) => onUpdateLayout({ cardRadius })}
			/>
		</div>
	);

	if (standalone) {
		return <>{controls}</>;
	}

	return (
		<AccordionSection
			title="Layout"
			icon={<SlidersHorizontal className="size-4" />}
			defaultOpen
		>
			<div className="pt-1">{controls}</div>
		</AccordionSection>
	);
}

function CardPresetButton({
	preset,
	label,
	activePreset,
	onSelect,
}: {
	preset: CardPreset;
	label: string;
	activePreset: CardPreset;
	onSelect: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const active = activePreset === preset;
	return (
		<button
			type="button"
			onClick={() => onSelect({ cardPreset: preset })}
			aria-pressed={active}
			className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
				active
					? "bg-white text-foreground shadow-xs"
					: "text-muted-foreground hover:text-foreground"
			}`}
		>
			{label}
		</button>
	);
}

const ROW_TEXT =
	"box-border block h-5 min-w-0 w-0 flex-1 px-1 text-left text-[11px] font-medium leading-5 text-foreground";
const FIELD = `${ROW_TEXT} cursor-text overflow-x-auto rounded-sm border-0 bg-transparent outline-none placeholder:text-foreground hover:bg-white focus:bg-white`;
/**
 * Multiline variant of FIELD — `min-h-5` instead of `h-5` so the row can grow
 * when the user presses Enter (see `field-sizing-content`), and no
 * `overflow-x-auto` since wrapping height, not horizontal scroll, is now how
 * overflow is handled. Only used where the row CONTAINER can grow with it
 * (`LayerRow.tsx`'s Layers panel) — `TimelineZoneList.tsx` renders
 * `LayoutRowEditor` at a hard-coded row height for its reorder/panel-height
 * math (`timeline-constants.ts`), so it deliberately keeps `multiline` off
 * and stays a single-line `<input>`.
 */
const FIELD_MULTILINE = `field-sizing-content box-border block min-h-5 min-w-0 w-0 flex-1 resize-none px-1 text-left text-[11px] font-medium leading-5 text-foreground cursor-text rounded-sm border-0 bg-transparent outline-none placeholder:text-foreground hover:bg-white focus:bg-white`;
const ICON_BTN =
	"inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground";

function TextEditHint({ onEdit }: { onEdit: () => void }) {
	return (
		<button
			type="button"
			onPointerDown={(e) => e.stopPropagation()}
			onClick={onEdit}
			className={ICON_BTN}
			aria-label="Edit text"
			title="Edit text"
		>
			<PencilSimple className="size-3" />
		</button>
	);
}

export function LayoutRowEditor({
	itemId,
	kind,
	label,
	layoutConfig,
	onUpdateLayout,
	products,
	onUpdateProduct,
	openCopyId,
	onToggleCopy,
	openExtraId,
	onToggleExtra,
	onFocusCopy,
	multiline = false,
}: {
	itemId: LayoutItemId;
	kind: LayoutNodeKind;
	label: string;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	openCopyId: CopyItemId | null;
	onToggleCopy: (id: CopyItemId) => void;
	openExtraId: "logo" | "product_info" | "clipart_badge" | null;
	onToggleExtra: (id: "logo" | "product_info" | "clipart_badge") => void;
	onFocusCopy: Dispatch<SetStateAction<CopyItemId | null>>;
	/** Lets Enter insert a newline and the row grow with it — see FIELD_MULTILINE's doc comment for why this must stay off in the Timeline. */
	multiline?: boolean;
}) {
	const node = getLayoutNode(layoutConfig, itemId);
	const textInputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

	if (kind === "text") {
		return (
			<>
				{multiline ? (
					<textarea
						ref={textInputRef as RefObject<HTMLTextAreaElement>}
						rows={1}
						value={node?.text ?? ""}
						onPointerDown={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
						onChange={(e) =>
							onUpdateLayout(
								patchLayoutNode(layoutConfig, itemId, { text: e.target.value }),
							)
						}
						onFocus={() => onFocusCopy(itemId)}
						onBlur={() =>
							onFocusCopy((prev) => (prev === itemId ? null : prev))
						}
						placeholder="Text"
						aria-label="Copy text"
						className={FIELD_MULTILINE}
					/>
				) : (
					<input
						ref={textInputRef as RefObject<HTMLInputElement>}
						type="text"
						value={node?.text ?? ""}
						onPointerDown={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
						onChange={(e) =>
							onUpdateLayout(
								patchLayoutNode(layoutConfig, itemId, { text: e.target.value }),
							)
						}
						onFocus={() => onFocusCopy(itemId)}
						onBlur={() =>
							onFocusCopy((prev) => (prev === itemId ? null : prev))
						}
						placeholder="Text"
						aria-label="Copy text"
						className={FIELD}
					/>
				)}
				<TextEditHint onEdit={() => textInputRef.current?.focus()} />
				<CopyStyleTrigger
					itemId={itemId}
					openId={openCopyId}
					onToggle={onToggleCopy}
					layoutConfig={layoutConfig}
					onUpdateLayout={onUpdateLayout}
				/>
			</>
		);
	}

	if (kind === "image") {
		return (
			<CustomImageField
				itemId={itemId}
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
		);
	}
	if (itemId === "title" || itemId === "cta") {
		const value =
			itemId === "title"
				? (layoutConfig.customTitleText ?? "")
				: (layoutConfig.ctaText ?? "");
		const onChangeValue = (nextValue: string) =>
			onUpdateLayout(
				itemId === "title"
					? {
							customTitleText: nextValue,
							contentOrigins: markTemplateContentEdited(
								layoutConfig.contentOrigins,
								"title",
							),
						}
					: {
							ctaText: nextValue,
							contentOrigins: markTemplateContentEdited(
								layoutConfig.contentOrigins,
								"cta",
							),
						},
			);
		return (
			<>
				{multiline ? (
					<textarea
						ref={textInputRef as RefObject<HTMLTextAreaElement>}
						rows={1}
						value={value}
						onPointerDown={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
						onChange={(e) => onChangeValue(e.target.value)}
						onFocus={() => onFocusCopy(itemId)}
						onBlur={() =>
							onFocusCopy((prev) => (prev === itemId ? null : prev))
						}
						placeholder={label}
						className={FIELD_MULTILINE}
					/>
				) : (
					<input
						ref={textInputRef as RefObject<HTMLInputElement>}
						type="text"
						value={value}
						onPointerDown={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
						onChange={(e) => onChangeValue(e.target.value)}
						onFocus={() => onFocusCopy(itemId)}
						onBlur={() =>
							onFocusCopy((prev) => (prev === itemId ? null : prev))
						}
						placeholder={label}
						className={FIELD}
					/>
				)}
				<TextEditHint onEdit={() => textInputRef.current?.focus()} />
				<CopyStyleTrigger
					itemId={itemId}
					openId={openCopyId}
					onToggle={onToggleCopy}
					layoutConfig={layoutConfig}
					onUpdateLayout={onUpdateLayout}
				/>
			</>
		);
	}

	if (itemId === "clipart_badge") {
		return (
			<>
				<span className={`${ROW_TEXT} truncate`}>{label}</span>
				<ExtraTrigger
					id="clipart_badge"
					openId={openExtraId}
					onToggle={onToggleExtra}
					layoutConfig={layoutConfig}
					onUpdateLayout={onUpdateLayout}
					products={products}
					onUpdateProduct={onUpdateProduct}
				/>
			</>
		);
	}

	if (itemId === "logo" || itemId === "product_info") {
		return (
			<>
				<span className={`${ROW_TEXT} truncate`}>{label}</span>
				<ExtraTrigger
					id={itemId}
					openId={openExtraId}
					onToggle={onToggleExtra}
					layoutConfig={layoutConfig}
					onUpdateLayout={onUpdateLayout}
					products={products}
					onUpdateProduct={onUpdateProduct}
				/>
			</>
		);
	}

	return <span className={`${ROW_TEXT} truncate`}>{label}</span>;
}

function CustomImageField({
	itemId,
	layoutConfig,
	onUpdateLayout,
}: {
	itemId: LayoutItemId;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const inputRef = useRef<HTMLInputElement>(null);
	const imageUrl = getLayoutNode(layoutConfig, itemId)?.imageUrl;
	return (
		<>
			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				className="hidden"
				onChange={(e) => {
					const file = e.target.files?.[0];
					if (!file) return;
					const reader = new FileReader();
					reader.onload = (event) => {
						onUpdateLayout(
							patchLayoutNode(layoutConfig, itemId, {
								imageUrl: event.target?.result as string,
							}),
						);
					};
					reader.readAsDataURL(file);
					e.target.value = "";
				}}
			/>
			<button
				type="button"
				onPointerDown={(e) => e.stopPropagation()}
				onClick={() => inputRef.current?.click()}
				className="flex min-w-0 flex-1 items-center gap-1.5"
			>
				<span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-dashed border-border bg-muted">
					{imageUrl ? (
						<img src={imageUrl} alt="" className="size-full object-contain" />
					) : (
						<ImageIcon className="size-3 text-muted-foreground" />
					)}
				</span>
				<span className="truncate text-[11px] font-medium text-foreground">
					{imageUrl ? "Ganti gambar" : "Upload gambar"}
				</span>
			</button>
		</>
	);
}

function ExtraTrigger({
	id,
	openId,
	onToggle,
	layoutConfig,
	onUpdateLayout,
	products,
	onUpdateProduct,
}: {
	id: "logo" | "product_info" | "clipart_badge";
	openId: "logo" | "product_info" | "clipart_badge" | null;
	onToggle: (id: "logo" | "product_info" | "clipart_badge") => void;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
}) {
	const buttonRef = useRef<HTMLButtonElement>(null);
	const extraLabel =
		id === "logo" ? "Brand" : id === "product_info" ? "Typography" : "Badge";
	return (
		<>
			<button
				ref={buttonRef}
				type="button"
				onPointerDown={(e) => e.stopPropagation()}
				onClick={(event) => {
					event.stopPropagation();
					onToggle(id);
				}}
				className={`${ICON_BTN} ${openId === id ? "text-foreground" : ""}`}
				aria-label={extraLabel}
				title={extraLabel}
			>
				<Gear className="size-3.5" />
			</button>
			{openId === id && buttonRef.current && (
				<SidePopover
					anchor={buttonRef.current}
					onClose={() => onToggle(id)}
					preferRight
				>
					<PropertiesPanel
						selectedItemId={id}
						layoutConfig={layoutConfig}
						products={products}
						onUpdateLayout={onUpdateLayout}
						onUpdateProduct={onUpdateProduct}
					/>
				</SidePopover>
			)}
		</>
	);
}
