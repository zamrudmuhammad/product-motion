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
import { getItemZone, productTypeInherit } from "../../../templates-engine";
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
	const setAlign = (align: CopyAlign) => {
		onUpdateLayout({
			copyStyles: {
				...layoutConfig.copyStyles,
				product_headline: {
					...layoutConfig.copyStyles?.product_headline,
					align,
				},
				product_desc: { ...layoutConfig.copyStyles?.product_desc, align },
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
							["auto", "Auto"],
							["left", <AlignLeft key="l" className="size-3.5" />],
							["center", <TextAlignCenter key="c" className="size-3.5" />],
							["right", <AlignRight key="r" className="size-3.5" />],
							["justify", <TextAlignJustify key="j" className="size-3.5" />],
						] as const
					).map(([id, icon]) => (
						<button
							key={id}
							type="button"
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
			/>
			<ProductTypeRow
				label="Desc"
				id="product_desc"
				layoutConfig={layoutConfig}
				inherit={inherit.product_desc}
				onUpdateLayout={onUpdateLayout}
			/>
		</div>
	);
}
