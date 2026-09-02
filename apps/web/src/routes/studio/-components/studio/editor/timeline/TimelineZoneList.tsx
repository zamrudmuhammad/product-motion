import {
	AlignBottom,
	DotsSixVertical,
	Eye,
	EyeSlash,
	SquaresFour,
	TextH,
	Trash,
} from "@phosphor-icons/react";
import type { PointerEvent, RefObject } from "react";
import { LayoutRowEditor } from "../LayoutOrganizer";
import { LAYOUT_ZONES } from "../layout-helpers";
import { itemsInZone } from "../templates-engine/layout-items";
import type {
	CanvasZone,
	CopyItemId,
	LayoutItemId,
	ProductItemData,
	TemplateElementLayout,
} from "../templates-engine/types";
import { kindIcon } from "../timeline-constants";

export interface TimelineZoneListProps {
	layoutConfig: TemplateElementLayout;
	products: ProductItemData[];
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	productClipOnly: boolean;
	selectedId: LayoutItemId | null;
	draggedLayoutItem: LayoutItemId | null;
	openCopyId: CopyItemId | null;
	openExtraId: "logo" | "product_info" | "clipart_badge" | null;
	durationSec: number;
	onSeek: (timeSec: number) => void;
	clipRangeRef: RefObject<HTMLDivElement | null>;
	onSelectItem: (id: LayoutItemId) => void;
	onToggleCopy: (id: CopyItemId) => void;
	onToggleExtra: (id: "logo" | "product_info" | "clipart_badge") => void;
	onHideLayoutItem: (itemId: LayoutItemId) => void;
	onDeleteItem: (itemId: LayoutItemId) => void;
	onLayoutPointerDown: (
		event: PointerEvent<HTMLButtonElement>,
		itemId: LayoutItemId,
	) => void;
	onFocusCopy: (
		value: CopyItemId | null | ((prev: CopyItemId | null) => CopyItemId | null),
	) => void;
}

export function TimelineZoneList({
	layoutConfig,
	products,
	onUpdateLayout,
	onUpdateProduct,
	productClipOnly,
	selectedId,
	draggedLayoutItem,
	openCopyId,
	openExtraId,
	durationSec,
	onSeek,
	clipRangeRef,
	onSelectItem,
	onToggleCopy,
	onToggleExtra,
	onHideLayoutItem,
	onDeleteItem,
	onLayoutPointerDown,
	onFocusCopy,
}: TimelineZoneListProps) {
	return (
		<>
			{LAYOUT_ZONES.map((zone, zoneIndex) => {
				const items = itemsInZone(layoutConfig, zone.id as CanvasZone);
				const isLastZone = zoneIndex === LAYOUT_ZONES.length - 1;
				return (
					<div
						key={zone.id}
						data-layout-zone={zone.id}
						className={`relative mx-2 mb-1.5 flex overflow-hidden last:mb-2 ${
							productClipOnly ? "" : "rounded-lg border border-border/50"
						}`}
					>
						{productClipOnly && (
							<div
								aria-hidden
								className="pointer-events-none absolute inset-y-0 left-0 w-64 rounded-l-lg rounded-r-md border border-border/50"
							/>
						)}
						<div className="flex w-14 shrink-0 items-center justify-center border-r border-border/40 bg-muted/50 px-0.5 py-1">
							{zone.id === "header" ? (
								<TextH
									className="size-4 text-muted-foreground"
									aria-label={zone.label}
								/>
							) : zone.id === "product_card" ? (
								<SquaresFour
									className="size-4 text-muted-foreground"
									aria-label={zone.label}
								/>
							) : (
								<AlignBottom
									className="size-4 text-muted-foreground"
									aria-label={zone.label}
								/>
							)}
						</div>
						<div
							data-layout-list
							className={`relative min-w-0 min-h-0 flex-1 divide-y divide-border/30 ${
								isLastZone ? "pb-2" : ""
							}`}
						>
							{items.map((item) => {
								const Icon = kindIcon(item.kind);
								const active = selectedId === item.id;
								return (
									<div
										key={item.id}
										data-layout-row={item.id}
										className={`flex h-5 items-center ${
											draggedLayoutItem === item.id
												? "bg-sky-50"
												: active
													? "bg-sky-50/80"
													: "hover:bg-muted/40"
										}`}
									>
										<div className="flex w-52 shrink-0 items-center gap-0.5 px-1.5">
											<button
												type="button"
												onPointerDown={(event) =>
													onLayoutPointerDown(event, item.id)
												}
												className={`inline-flex size-5 shrink-0 touch-none items-center justify-center rounded-sm text-foreground ${
													draggedLayoutItem === item.id
														? "cursor-grabbing"
														: "cursor-grab"
												}`}
												aria-label={`Drag ${item.label}`}
											>
												<DotsSixVertical className="size-3.5" weight="bold" />
											</button>
											<Icon className="size-3.5 shrink-0 text-muted-foreground" />
											<div className="flex min-w-0 flex-1 items-center">
												<LayoutRowEditor
													itemId={item.id}
													kind={item.kind}
													label={item.label}
													layoutConfig={layoutConfig}
													onUpdateLayout={onUpdateLayout}
													products={products}
													onUpdateProduct={onUpdateProduct}
													openCopyId={openCopyId}
													onToggleCopy={onToggleCopy}
													openExtraId={openExtraId}
													onToggleExtra={onToggleExtra}
													onFocusCopy={onFocusCopy}
												/>
											</div>
											<button
												type="button"
												onPointerDown={(event) => event.stopPropagation()}
												onClick={() => onHideLayoutItem(item.id)}
												className={`inline-flex size-5 shrink-0 items-center justify-center rounded-sm ${
													item.hidden
														? "text-rose-400"
														: "text-muted-foreground hover:text-foreground"
												}`}
												aria-label={
													item.hidden
														? `Tampilkan ${item.label}`
														: `Sembunyikan ${item.label}`
												}
											>
												{item.hidden ? (
													<EyeSlash className="size-3.5" />
												) : (
													<Eye className="size-3.5" />
												)}
											</button>
											{(item.kind === "text" || item.kind === "image") && (
												<button
													type="button"
													onPointerDown={(event) => event.stopPropagation()}
													onClick={() => onDeleteItem(item.id)}
													className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-rose-500"
													aria-label={`Hapus ${item.label}`}
												>
													<Trash className="size-3.5" />
												</button>
											)}
										</div>
										<button
											type="button"
											disabled={productClipOnly}
											className="relative min-h-6 min-w-0 flex-1 px-2 py-0.5"
											aria-label={
												productClipOnly
													? `Track ${item.label}`
													: `Seek to ${item.label}`
											}
											onClick={
												productClipOnly
													? undefined
													: (event) => {
															event.stopPropagation();
															const el = clipRangeRef.current;
															if (!el) return;
															const rect = el.getBoundingClientRect();
															if (rect.width <= 0) return;
															const percent = Math.max(
																0,
																Math.min(
																	1,
																	(event.clientX - rect.left) / rect.width,
																),
															);
															onSeek(percent * durationSec);
															onSelectItem(item.id);
														}
											}
											onKeyDown={
												productClipOnly
													? undefined
													: (event) => {
															if (event.key === "Enter" || event.key === " ") {
																event.preventDefault();
																onSelectItem(item.id);
															}
														}
											}
										>
											{!productClipOnly && (
												<div
													className={`absolute inset-y-1 left-0 right-0 rounded-md ${
														active ? "bg-sky-400" : "bg-muted-foreground/20"
													} ${item.hidden ? "opacity-40" : ""}`}
												>
													<span className="absolute inset-y-0.5 left-0.5 w-0.5 rounded-full bg-white/80" />
													<span className="absolute inset-y-0.5 right-0.5 w-0.5 rounded-full bg-white/80" />
												</div>
											)}
										</button>
									</div>
								);
							})}
							{items.length === 0 && (
								<div className="flex h-6 items-center px-3 text-[11px] text-muted-foreground/70">
									Drop here
								</div>
							)}
						</div>
					</div>
				);
			})}
		</>
	);
}
