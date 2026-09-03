import {
	Gear,
	PaintBucket,
	Scales,
	SlidersHorizontal,
	SquaresFour,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { AccordionSection } from "../common/AccordionSection";
import { CanvasScaleControl } from "./canvas-scale/CanvasScaleControl";
import { CopyStylePopover } from "./copy/CopyStylePopover";
import { configKind } from "./copy/canvas-item-helpers";
import {
	BadgeSettings,
	LogoSettings,
	ProductTypeSettings,
} from "./copy/item-extra-settings";
import type { BackgroundShaderState, BaseBackground } from "./features/shaders";
import { LayoutOrganizer } from "./LayoutOrganizer";
import { BackgroundTabs } from "./right-panel/BackgroundTabs";
import { LAYOUT_ITEM_BY_ID } from "./templates-engine/layout-items";
import type {
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "./templates-engine/types";

export interface RightPanelProps {
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onHighlightCopy?: (id: CopyItemId | null) => void;
	backgroundStyle?: React.CSSProperties;
	onBackgroundChange?: (style: React.CSSProperties) => void;
	onBaseBackgroundChange?: (b: BaseBackground) => void;
	shader?: BackgroundShaderState;
	onShaderChange?: (s: BackgroundShaderState) => void;
	selectedItemId?: CopyItemId | null;
}

function PropertiesContent({
	selectedItemId,
	layoutConfig,
	products,
	onUpdateLayout,
	onUpdateProduct,
}: {
	selectedItemId: CopyItemId;
	layoutConfig: TemplateElementLayout;
	products: ProductItemData[];
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
}) {
	const kind = configKind(selectedItemId, layoutConfig);
	if (kind === "logo") {
		return (
			<LogoSettings
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
		);
	}
	if (kind === "product_info") {
		return (
			<ProductTypeSettings
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
		);
	}
	if (kind === "badge") {
		return (
			<BadgeSettings
				products={products}
				onUpdateProduct={onUpdateProduct}
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
		);
	}
	if (kind === "copy") {
		return (
			<CopyStylePopover
				itemId={selectedItemId}
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
				panel
			/>
		);
	}
	return (
		<p className="text-[10px] text-muted-foreground">
			Upload settings for this image will appear here.
		</p>
	);
}

export function RightPanel({
	layoutConfig,
	onUpdateLayout,
	products,
	onUpdateProduct,
	onHighlightCopy,
	onBackgroundChange,
	onBaseBackgroundChange,
	shader,
	onShaderChange,
	selectedItemId = null,
}: RightPanelProps) {
	const panelScrollRef = useRef<HTMLDivElement>(null);
	const panelScrollInnerRef = useRef<HTMLDivElement>(null);
	const panelGutterRef = useRef<HTMLDivElement>(null);
	const panelGutterSpacerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const content = panelScrollRef.current;
		const inner = panelScrollInnerRef.current;
		const gutter = panelGutterRef.current;
		const spacer = panelGutterSpacerRef.current;
		if (!content || !inner || !gutter || !spacer) return;

		let syncing = false;
		const updateSpacer = () => {
			spacer.style.height = `${content.scrollHeight}px`;
		};
		const onContentScroll = () => {
			if (syncing) return;
			syncing = true;
			gutter.scrollTop = content.scrollTop;
			syncing = false;
		};
		const onGutterScroll = () => {
			if (syncing) return;
			syncing = true;
			content.scrollTop = gutter.scrollTop;
			syncing = false;
		};

		updateSpacer();
		const ro = new ResizeObserver(updateSpacer);
		ro.observe(content);
		ro.observe(inner);
		content.addEventListener("scroll", onContentScroll, { passive: true });
		gutter.addEventListener("scroll", onGutterScroll, { passive: true });
		return () => {
			ro.disconnect();
			content.removeEventListener("scroll", onContentScroll);
			gutter.removeEventListener("scroll", onGutterScroll);
		};
	}, []);

	const [activeTab, setActiveTab] = useState<"properties" | "style">(
		selectedItemId ? "properties" : "style",
	);
	useEffect(() => {
		if (selectedItemId) {
			setActiveTab("properties");
		}
	}, [selectedItemId]);
	const itemName = selectedItemId
		? (LAYOUT_ITEM_BY_ID[selectedItemId as keyof typeof LAYOUT_ITEM_BY_ID]
				?.label ?? selectedItemId)
		: "Properties";

	return (
		<aside className="flex min-h-0 w-64 shrink-0 overflow-hidden rounded-lg bg-[#eeeeee]">
			<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg">
				<div className="shrink-0 flex items-center justify-between bg-[#E0F1FF] px-3 pt-2.5 pb-1.5">
					<div
						className="flex items-center gap-4"
						role="tablist"
						aria-label="Right panel tabs"
					>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "style"}
							onClick={() => setActiveTab("style")}
							className={`text-[13px] font-medium transition-colors ${
								activeTab === "style"
									? "font-semibold text-[#0A6CFF]"
									: "text-[#0A6CFF]/70 hover:text-[#0A6CFF]"
							}`}
						>
							Style
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "properties"}
							onClick={() => setActiveTab("properties")}
							className={`text-[13px] font-medium transition-colors ${
								activeTab === "properties"
									? "font-semibold text-[#0A6CFF]"
									: "text-[#0A6CFF]/70 hover:text-[#0A6CFF]"
							}`}
						>
							Properties
						</button>
					</div>
					<div className="text-[#0A6CFF]">
						{activeTab === "properties" ? (
							<Gear className="size-4" />
						) : (
							<SquaresFour className="size-4" />
						)}
					</div>
				</div>
				<div
					ref={panelScrollRef}
					className="min-h-0 flex-1 overflow-y-auto p-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
				>
					<div ref={panelScrollInnerRef} className="space-y-3 bg-[#E0F1FF]">
						{activeTab === "properties" ? (
							<AccordionSection
								key={selectedItemId ?? "none"}
								title={itemName}
								icon={<Gear className="size-4" />}
								defaultOpen={Boolean(selectedItemId)}
							>
								{selectedItemId ? (
									<div className="space-y-3">
										<PropertiesContent
											selectedItemId={selectedItemId}
											layoutConfig={layoutConfig}
											products={products}
											onUpdateLayout={onUpdateLayout}
											onUpdateProduct={onUpdateProduct}
										/>
									</div>
								) : (
									<p className="text-[11px] text-muted-foreground">
										Click a canvas or timeline element to edit its properties.
									</p>
								)}
							</AccordionSection>
						) : (
							<AccordionSection
								title="Layout"
								icon={<SlidersHorizontal className="size-4" />}
								defaultOpen
							>
								<div className="space-y-3">
									<LayoutOrganizer
										layoutConfig={layoutConfig}
										onUpdateLayout={onUpdateLayout}
										products={products}
										onUpdateProduct={onUpdateProduct}
										onHighlightCopy={onHighlightCopy}
										scrollRef={panelScrollRef}
										gutterRef={panelGutterRef}
										standalone
									/>

									<div className="border-t border-border/40 pt-3">
										<div className="mb-2 flex items-center gap-2">
											<Scales className="size-4 text-foreground" />
											<span className="text-[12px] font-semibold text-foreground">
												Scale
											</span>
										</div>
										<CanvasScaleControl
											value={layoutConfig.contentScale ?? 1}
											onChange={(next) =>
												onUpdateLayout({ contentScale: next })
											}
										/>
									</div>

									<div className="border-t border-border/40 pt-3">
										<div className="mb-2 flex items-center gap-2">
											<PaintBucket className="size-4 text-foreground" />
											<span className="text-[12px] font-semibold text-foreground">
												Background
											</span>
										</div>
										<BackgroundTabs
											onBackgroundChange={onBackgroundChange}
											onBaseBackgroundChange={onBaseBackgroundChange}
											shader={shader}
											onShaderChange={onShaderChange}
										/>
									</div>
								</div>
							</AccordionSection>
						)}
					</div>
				</div>
			</div>
			<div
				ref={panelGutterRef}
				className="w-2.5 shrink-0 overflow-y-auto overflow-x-hidden [overflow-anchor:none] [scrollbar-color:rgba(0,0,0,0.28)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/25 [&::-webkit-scrollbar-track]:bg-transparent"
			>
				<div ref={panelGutterSpacerRef} aria-hidden className="w-px" />
			</div>
		</aside>
	);
}
