import {
	Gear,
	PaintBucket,
	Pulse,
	Scales,
	SlidersHorizontal,
	SquaresFour,
} from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { AccordionSection } from "../../common/AccordionSection";
import { CanvasScaleControl } from "../canvas-scale/CanvasScaleControl";
import type {
	BackgroundShaderState,
	BaseBackground,
} from "../features/shaders";
import { LayoutOrganizer } from "../LayoutOrganizer";
import type {
	CopyItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../templates-engine";
import { LAYOUT_ITEM_BY_ID } from "../templates-engine";
import { BackgroundTabs } from "./BackgroundTabs";
import { MotionPanel } from "./motion";
import { LayersSection, PropertiesPanel } from "./properties";

export interface RightPanelProps {
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	durationSec?: number;
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	onHighlightCopy?: (id: CopyItemId | null) => void;
	backgroundStyle?: React.CSSProperties;
	onBackgroundChange?: (style: React.CSSProperties) => void;
	baseBackground?: BaseBackground;
	onBaseBackgroundChange?: (b: BaseBackground) => void;
	shader?: BackgroundShaderState;
	onShaderChange?: (s: BackgroundShaderState) => void;
	selectedItemId?: CopyItemId | null;
	activeTab: "properties" | "style" | "motion";
	onActiveTabChange: (tab: "properties" | "style" | "motion") => void;
	layersOpen: boolean;
	onLayersOpenChange: (open: boolean) => void;
}

export function RightPanel({
	layoutConfig,
	onUpdateLayout,
	products,
	onUpdateProduct,
	onHighlightCopy,
	onBackgroundChange,
	baseBackground,
	onBaseBackgroundChange,
	shader,
	onShaderChange,
	selectedItemId = null,
	activeTab,
	onActiveTabChange,
	layersOpen,
	onLayersOpenChange,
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

	const setActiveTab = onActiveTabChange;
	useEffect(() => {
		if (selectedItemId) {
			setActiveTab("properties");
		} else {
			setActiveTab("style");
		}
	}, [selectedItemId, setActiveTab]);
	const itemName = selectedItemId
		? (LAYOUT_ITEM_BY_ID[selectedItemId as keyof typeof LAYOUT_ITEM_BY_ID]
				?.label ?? selectedItemId)
		: "Properties";

	return (
		<aside
			data-studio-region=""
			className="flex min-h-0 w-64 shrink-0 overflow-hidden rounded-lg bg-[#eeeeee]"
		>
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
									: "text-[#0A6CFF]/40 hover:text-[#0A6CFF]/80"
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
									: "text-[#0A6CFF]/40 hover:text-[#0A6CFF]/80"
							}`}
						>
							Properties
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "motion"}
							onClick={() => setActiveTab("motion")}
							className={`text-[13px] font-medium transition-colors ${
								activeTab === "motion"
									? "font-semibold text-[#0A6CFF]"
									: "text-[#0A6CFF]/40 hover:text-[#0A6CFF]/80"
							}`}
						>
							Motion
						</button>
					</div>
					<div className="text-[#0A6CFF]">
						{activeTab === "properties" ? (
							<Gear className="size-4" />
						) : activeTab === "motion" ? (
							<Pulse className="size-4" />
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
								title="Layers"
								icon={<SquaresFour className="size-4" />}
								open={layersOpen}
								onOpenChange={onLayersOpenChange}
							>
								<LayersSection
									layoutConfig={layoutConfig}
									products={products}
									onUpdateLayout={onUpdateLayout}
									onUpdateProduct={onUpdateProduct}
									onHighlightCopy={onHighlightCopy}
								/>
							</AccordionSection>
						) : null}
						{activeTab === "properties" ? (
							<AccordionSection
								key={selectedItemId ?? "none"}
								title={itemName}
								icon={<Gear className="size-4" />}
								defaultOpen={Boolean(selectedItemId)}
							>
								{selectedItemId ? (
									<div className="space-y-3">
										<PropertiesPanel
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
						) : activeTab === "motion" ? (
							<AccordionSection
								title="Motion"
								icon={<Pulse className="size-4" />}
								defaultOpen
							>
								<MotionPanel
									layoutConfig={layoutConfig}
									onUpdateLayout={onUpdateLayout}
								/>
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
										<div className="space-y-1.5">
											<ZoneScaleRow
												label="Header"
												value={layoutConfig.zoneScale?.header ?? 1}
												onChange={(header) =>
													onUpdateLayout({
														zoneScale: { ...layoutConfig.zoneScale, header },
													})
												}
											/>
											<ZoneScaleRow
												label="Card"
												value={layoutConfig.zoneScale?.product_card ?? 1}
												onChange={(product_card) =>
													onUpdateLayout({
														zoneScale: {
															...layoutConfig.zoneScale,
															product_card,
														},
													})
												}
											/>
											<ZoneScaleRow
												label="Footer"
												value={layoutConfig.zoneScale?.footer ?? 1}
												onChange={(footer) =>
													onUpdateLayout({
														zoneScale: { ...layoutConfig.zoneScale, footer },
													})
												}
											/>
										</div>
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
											baseBackground={baseBackground}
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
				className="w-2.5 shrink-0 overflow-y-auto overflow-x-hidden [overflow-anchor:none] [scrollbar-color:rgba(0,0,0,0.28)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent"
			>
				<div ref={panelGutterSpacerRef} aria-hidden className="w-px" />
			</div>
		</aside>
	);
}

function ZoneScaleRow({
	label,
	value,
	onChange,
}: {
	label: string;
	value: number;
	onChange: (next: number) => void;
}) {
	return (
		<div className="flex items-center justify-between gap-2">
			<span className="shrink-0 text-[11px] font-medium text-foreground">
				{label}
			</span>
			<CanvasScaleControl value={value} onChange={onChange} />
		</div>
	);
}
