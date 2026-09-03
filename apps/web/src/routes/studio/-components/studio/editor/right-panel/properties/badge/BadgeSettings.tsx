import { ArrowClockwise } from "@phosphor-icons/react";
import { CopyItemPosition } from "../../../copy";
import {
	BADGE_KIND_OPTIONS,
	type BadgeKind,
	type ProductBadge,
	type ProductItemData,
	resolveBadgeLook,
	resolveCopyStyle,
	type TemplateElementLayout,
} from "../../../templates-engine";
import { ProductTypeRow } from "../shared/ProductTypeRow";
import { BadgeLookPicks } from "./BadgeLookPicks";

export function BadgeSettings({
	products,
	onUpdateProduct,
	layoutConfig,
	onUpdateLayout,
}: {
	products: ProductItemData[];
	onUpdateProduct: (id: string, patch: Partial<ProductItemData>) => void;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const inherit = resolveCopyStyle("clipart_badge", layoutConfig);
	const patchBadge = (
		productId: string,
		current: ProductBadge | undefined,
		next: Partial<ProductBadge>,
	) => {
		const kind = next.kind ?? current?.kind ?? "none";
		if (kind === "none") {
			onUpdateProduct(productId, { badge: undefined });
			return;
		}
		onUpdateProduct(productId, { badge: { ...current, ...next, kind } });
	};
	return (
		<div className="space-y-3">
			<CopyItemPosition
				itemId="clipart_badge"
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
			<span className="text-[10px] font-semibold text-muted-foreground">
				Badge
			</span>
			<div className="space-y-2.5">
				{products.map((product, index) => {
					const kind = product.badge?.kind ?? "none";
					const look = product.badge ? resolveBadgeLook(product.badge) : null;
					return (
						<div
							key={product.id}
							className={`space-y-1 ${index > 0 ? "border-t border-neutral-200 pt-2.5" : ""}`}
						>
							<div className="flex items-center gap-1.5">
								{product.image ? (
									<img
										src={product.image}
										alt=""
										className="size-6 shrink-0 rounded object-cover"
									/>
								) : (
									<span className="size-6 shrink-0 rounded bg-muted" />
								)}
								<span className="min-w-0 flex-1 truncate text-[11px] font-medium">
									{product.headline || "Product"}
								</span>
								<button
									type="button"
									title="Reset badge"
									disabled={kind === "none"}
									onClick={() =>
										onUpdateProduct(product.id, {
											badge: kind === "none" ? undefined : { kind },
										})
									}
									className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
								>
									<ArrowClockwise className="size-3.5" />
								</button>
							</div>
							<div className="flex items-center gap-1">
								<select
									value={kind}
									onChange={(e) => {
										const next = e.target.value as BadgeKind;
										if (next === "none") {
											onUpdateProduct(product.id, { badge: undefined });
											return;
										}
										patchBadge(product.id, product.badge, {
											kind: next,
											text:
												next === "custom"
													? (product.badge?.text ?? "")
													: product.badge?.text,
										});
									}}
									aria-label="Badge style"
									className="h-6 min-w-0 flex-1 rounded-md border border-border bg-white px-1 text-[11px] outline-none"
								>
									{BADGE_KIND_OPTIONS.map((opt) => (
										<option key={opt.kind} value={opt.kind}>
											{opt.label}
										</option>
									))}
								</select>
								{look && (
									<BadgeLookPicks
										icon={look.icon}
										shape={look.shape}
										bg={look.bg}
										color={look.color}
										onIcon={(icon) =>
											patchBadge(product.id, product.badge, { icon })
										}
										onShape={(shape) =>
											patchBadge(product.id, product.badge, { shape })
										}
										onBg={(bg) => patchBadge(product.id, product.badge, { bg })}
										onColor={(color) =>
											patchBadge(product.id, product.badge, { color })
										}
									/>
								)}
							</div>
							{kind === "custom" && (
								<textarea
									value={product.badge?.text ?? ""}
									placeholder="Badge text — Enter for new line"
									aria-label="Badge text"
									rows={3}
									onChange={(e) =>
										patchBadge(product.id, product.badge, {
											text: e.target.value,
										})
									}
									className="w-full resize-y rounded-md border border-border px-1 py-1 text-[11px] leading-tight outline-none"
								/>
							)}
						</div>
					);
				})}
			</div>
			<div className="border-t border-border/50 pt-2">
				<ProductTypeRow
					label="Typography"
					id="clipart_badge"
					layoutConfig={layoutConfig}
					inherit={{
						fontWeight: inherit.fontWeight,
						fontSize: inherit.fontSize,
						color: inherit.color,
					}}
					onUpdateLayout={onUpdateLayout}
					showColor={false}
				/>
			</div>
		</div>
	);
}
