import {
	AlignLeft,
	AlignRight,
	TextAlignCenter,
	TextAlignJustify,
} from "@phosphor-icons/react";
import { CopyItemPosition } from "../../../copy";
import type {
	CopyAlign,
	TemplateElementLayout,
} from "../../../templates-engine";
import {
	CURRENCY_OPTIONS,
	DEFAULT_CURRENCY,
	getItemZone,
	productTypeInherit,
} from "../../../templates-engine";
import { ProductTypeRow } from "../shared/ProductTypeRow";

export function ProductTypeSettings({
	layoutConfig,
	onUpdateLayout,
}: {
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const inherit = productTypeInherit(getItemZone(layoutConfig, "product_info"));
	const alignChoice =
		layoutConfig.copyStyles?.product_headline?.align ?? "auto";
	const fieldHidden = layoutConfig.productInfoHidden ?? {};
	const toggleField = (field: "headline" | "description" | "price") => {
		onUpdateLayout({
			productInfoHidden: { ...fieldHidden, [field]: !fieldHidden[field] },
		});
	};
	const setAlign = (align: CopyAlign) => {
		onUpdateLayout({
			copyStyles: {
				...layoutConfig.copyStyles,
				product_headline: {
					...layoutConfig.copyStyles?.product_headline,
					align,
				},
				product_desc: { ...layoutConfig.copyStyles?.product_desc, align },
				product_price: { ...layoutConfig.copyStyles?.product_price, align },
			},
		});
	};
	return (
		<div className="space-y-3">
			<CopyItemPosition
				itemId="product_info"
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
			<div className="flex items-center gap-2">
				<span className="w-14 shrink-0 text-[10px] text-muted-foreground">
					Align
				</span>
				<div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
					{(
						[
							["auto", "Auto", "Auto: ikut posisi kotak (Position) di atas"],
							["left", <AlignLeft key="l" className="size-3.5" />, "Rata kiri"],
							[
								"center",
								<TextAlignCenter key="c" className="size-3.5" />,
								"Rata tengah",
							],
							[
								"right",
								<AlignRight key="r" className="size-3.5" />,
								"Rata kanan",
							],
							[
								"justify",
								<TextAlignJustify key="j" className="size-3.5" />,
								"Rata kiri-kanan — hanya terlihat efeknya pada teks yang membungkus ke banyak baris",
							],
						] as const
					).map(([id, icon, title]) => (
						<button
							key={id}
							type="button"
							title={title}
							onClick={() => setAlign(id)}
							className={`inline-flex h-6 min-w-6 flex-1 items-center justify-center rounded-md text-[10px] font-semibold ${
								alignChoice === id
									? "bg-white text-foreground shadow-xs"
									: "text-muted-foreground hover:text-foreground"
							}`}
						>
							{icon}
						</button>
					))}
				</div>
			</div>
			<ProductTypeRow
				label="Name"
				id="product_headline"
				layoutConfig={layoutConfig}
				inherit={inherit.product_headline}
				onUpdateLayout={onUpdateLayout}
				showCase
				hidden={Boolean(fieldHidden.headline)}
				onToggleHidden={() => toggleField("headline")}
			/>
			<ProductTypeRow
				label="Desc"
				id="product_desc"
				layoutConfig={layoutConfig}
				inherit={inherit.product_desc}
				onUpdateLayout={onUpdateLayout}
				showCase
				hidden={Boolean(fieldHidden.description)}
				onToggleHidden={() => toggleField("description")}
			/>
			<ProductTypeRow
				label="Price"
				id="product_price"
				layoutConfig={layoutConfig}
				inherit={inherit.product_price}
				onUpdateLayout={onUpdateLayout}
				showCase
				hidden={Boolean(fieldHidden.price)}
				onToggleHidden={() => toggleField("price")}
			/>
			<div className="flex items-center gap-2">
				<span className="w-14 shrink-0 text-[10px] text-muted-foreground">
					Currency
				</span>
				<select
					value={layoutConfig.currency ?? DEFAULT_CURRENCY}
					onChange={(e) => onUpdateLayout({ currency: e.target.value })}
					aria-label="Currency"
					className="h-7 min-w-0 flex-1 rounded-md border border-border/70 bg-white px-1.5 text-[10px] outline-none"
				>
					{CURRENCY_OPTIONS.map((option) => (
						<option key={option.code} value={option.code}>
							{option.label}
						</option>
					))}
				</select>
			</div>
		</div>
	);
}
