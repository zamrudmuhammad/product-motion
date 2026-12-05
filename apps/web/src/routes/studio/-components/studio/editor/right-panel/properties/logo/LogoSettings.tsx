import { Plus } from "@phosphor-icons/react";
import { useRef } from "react";
import { CopyItemPosition } from "../../../copy";
import type { TemplateElementLayout } from "../../../templates-engine";
import {
	DEFAULT_BRAND_LOGO_SRC,
	resolveBrandMarkMode,
	resolveCopyStyle,
} from "../../../templates-engine";
import { markTemplateContentEdited } from "../../../templates-engine/content";
import { ProductTypeRow } from "../shared/ProductTypeRow";

export function LogoSettings({
	layoutConfig,
	onUpdateLayout,
}: {
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const logoInputRef = useRef<HTMLInputElement>(null);
	const brandMode = resolveBrandMarkMode(layoutConfig);
	const logoType = resolveCopyStyle("logo", layoutConfig);
	const onLogoFile = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (load) => {
			onUpdateLayout({
				brandLogoImage: load.target?.result as string,
				brandMarkMode: "logo",
			});
		};
		reader.readAsDataURL(file);
		event.target.value = "";
	};
	return (
		<div className="space-y-3">
			<CopyItemPosition
				itemId="logo"
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
			<div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border/60 bg-muted/40 p-1">
				<button
					type="button"
					onClick={() =>
						onUpdateLayout({
							brandMarkMode: "logo",
							brandLogoImage:
								layoutConfig.brandLogoImage || DEFAULT_BRAND_LOGO_SRC,
						})
					}
					className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
						brandMode === "logo"
							? "bg-white text-foreground shadow-xs"
							: "text-muted-foreground hover:text-foreground"
					}`}
				>
					Logo
				</button>
				<button
					type="button"
					onClick={() =>
						onUpdateLayout({
							brandMarkMode: "text",
							contentOrigins: markTemplateContentEdited(
								layoutConfig.contentOrigins,
								"brand",
							),
						})
					}
					className={`flex items-center justify-center rounded-md py-1 text-[10px] font-semibold transition-all ${
						brandMode === "text"
							? "bg-white text-foreground shadow-xs"
							: "text-muted-foreground hover:text-foreground"
					}`}
				>
					Teks
				</button>
			</div>
			<input
				ref={logoInputRef}
				type="file"
				accept=".svg,image/svg+xml,.webp,image/webp,image/png,image/jpeg,image/gif,image/*"
				className="hidden"
				onChange={onLogoFile}
			/>
			{brandMode === "logo" ? (
				<div className="flex items-center gap-3">
					<button
						type="button"
						onClick={() => logoInputRef.current?.click()}
						className="group relative flex size-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-white p-1 shadow-sm transition-colors hover:border-foreground/40"
						title="Upload Brand Logo"
					>
						{layoutConfig.brandLogoImage ? (
							<img
								src={layoutConfig.brandLogoImage}
								alt="Brand Logo"
								className="size-full object-contain"
							/>
						) : (
							<div className="flex flex-col items-center justify-center text-muted-foreground/60 group-hover:text-foreground">
								<Plus className="size-4" />
								<span className="text-[8px] font-semibold">LOGO</span>
							</div>
						)}
					</button>
					<div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
						<div className="flex items-center justify-between">
							<span className="truncate text-xs font-semibold text-foreground">
								{layoutConfig.brandLogoImage === DEFAULT_BRAND_LOGO_SRC
									? "Logo Default"
									: layoutConfig.brandLogoImage
										? "Custom Logo"
										: "Belum ada logo"}
							</span>
							{layoutConfig.brandLogoImage && (
								<button
									type="button"
									onClick={() =>
										onUpdateLayout({
											brandLogoImage: undefined,
											brandMarkMode: "text",
											contentOrigins: markTemplateContentEdited(
												layoutConfig.contentOrigins,
												"brand",
											),
										})
									}
									className="text-[10px] font-medium text-rose-500 hover:text-rose-600"
								>
									Hapus
								</button>
							)}
						</div>
						<button
							type="button"
							onClick={() => logoInputRef.current?.click()}
							className="inline-flex items-center justify-center rounded border border-border/80 bg-white px-2 py-1 text-[11px] font-medium text-foreground shadow-xs transition-colors hover:bg-muted/30"
						>
							{layoutConfig.brandLogoImage ? "Ganti Logo" : "Upload Logo"}
						</button>
					</div>
				</div>
			) : (
				<div className="space-y-2">
					<div>
						<label
							htmlFor="brand-name"
							className="mb-1 block text-[11px] font-medium text-foreground"
						>
							Brand Name
						</label>
						<input
							id="brand-name"
							type="text"
							value={layoutConfig.customBrandText ?? "COMPLEX"}
							onPointerDown={(event) => event.stopPropagation()}
							onChange={(e) =>
								onUpdateLayout({
									customBrandText: e.target.value,
									contentOrigins: markTemplateContentEdited(
										layoutConfig.contentOrigins,
										"brand",
									),
								})
							}
							placeholder="Brand name..."
							className="relative z-10 h-7 w-full rounded border border-border bg-white px-2 text-[11px] outline-none select-text focus:border-foreground"
						/>
					</div>
					<ProductTypeRow
						label="Typography"
						id="logo"
						layoutConfig={layoutConfig}
						inherit={{
							fontWeight: logoType.fontWeight,
							fontSize: logoType.fontSize,
							color: logoType.color,
						}}
						onUpdateLayout={onUpdateLayout}
					/>
				</div>
			)}
		</div>
	);
}
