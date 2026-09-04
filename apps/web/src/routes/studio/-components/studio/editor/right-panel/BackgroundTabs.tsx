import { Check } from "@phosphor-icons/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
	type BackgroundShaderState,
	type BaseBackground,
	ShaderBackgroundInspector,
} from "../features/shaders";
import { CustomGradientEditor } from "./CustomGradientEditor";
import {
	GRADIENT_PRESETS,
	hexToRgb,
	parseLinearGradientCss,
	toneAtPos,
} from "./gradient-helpers";

const BG_TABS = [
	{ id: "solid", label: "Solid" },
	{ id: "gradient", label: "Gradient" },
	{ id: "image", label: "Image" },
	{ id: "deco", label: "Deco" },
] as const;

const TONE_STEPS = [0.0, 0.25, 0.5, 0.75, 1.0];
const BG_IMAGE_STORAGE_KEY = "studio.backgroundImage";

type BgTab = (typeof BG_TABS)[number]["id"];

interface BackgroundTabsProps {
	onBackgroundChange?: (style: CSSProperties) => void;
	onBaseBackgroundChange?: (b: BaseBackground) => void;
	shader?: BackgroundShaderState;
	onShaderChange?: (s: BackgroundShaderState) => void;
}

export function BackgroundTabs({
	onBackgroundChange,
	onBaseBackgroundChange,
	shader,
	onShaderChange,
}: BackgroundTabsProps) {
	const [tab, setTab] = useState<BgTab>("solid");
	const [baseColor, setBaseColor] = useState("#000000");
	const [selectedTonePos, setSelectedTonePos] = useState<number | null>(null);
	const [activeSolid, setActiveSolid] = useState("#000000");
	const [inputHex, setInputHex] = useState("000000");
	const [imageUrl, setImageUrl] = useState<string | null>(null);
	const hasLoadedStoredImage = useRef(false);

	const colorInputRef = useRef<HTMLInputElement>(null);
	const imageInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (!hasLoadedStoredImage.current) {
			hasLoadedStoredImage.current = true;
			return;
		}
		try {
			if (imageUrl) {
				localStorage.setItem(BG_IMAGE_STORAGE_KEY, imageUrl);
			} else {
				localStorage.removeItem(BG_IMAGE_STORAGE_KEY);
			}
		} catch {
			// ignore quota/storage errors
		}
	}, [imageUrl]);

	const apply = (style: CSSProperties) => onBackgroundChange?.(style);
	const applySolid = (hex: string) => {
		apply({ background: hex });
		onBaseBackgroundChange?.({ kind: "solid", color: hex });
	};
	const applyGradient = (css: string) => {
		apply({ background: css });
		const parsed = parseLinearGradientCss(css);
		if (parsed) onBaseBackgroundChange?.({ kind: "gradient", ...parsed });
	};
	const applyImage = (url: string) => {
		apply({
			backgroundImage: `url(${url})`,
			backgroundSize: "cover",
			backgroundPosition: "center",
		});
		onBaseBackgroundChange?.({ kind: "image", url });
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: run once on mount to restore the persisted background image
	useEffect(() => {
		try {
			const stored = localStorage.getItem(BG_IMAGE_STORAGE_KEY);
			if (stored) {
				setImageUrl(stored);
				applyImage(stored);
			}
		} catch {
			// ignore storage read errors
		}
	}, []);

	const currentStepTones = TONE_STEPS.map((t) => toneAtPos(baseColor, t));

	const handleBaseChange = (newBase: string) => {
		const upper = newBase.toUpperCase();
		setBaseColor(upper);
		setInputHex(upper.replace("#", ""));
		setSelectedTonePos(null);
		setActiveSolid(upper);
		applySolid(upper);
	};

	const handleToneStepSelect = (toneHex: string, stepIndex: number) => {
		setSelectedTonePos(stepIndex);
		setActiveSolid(toneHex);
		setInputHex(toneHex.replace("#", ""));
		applySolid(toneHex);
	};

	const handleHexInputChange = (raw: string) => {
		const clean = raw.replace(/[^0-9A-Fa-f]/g, "").slice(0, 6);
		setInputHex(clean);
		if (clean.length === 6 || clean.length === 3) {
			handleBaseChange(`#${clean}`);
		}
	};

	return (
		<div className="space-y-3">
			<div className="flex gap-0.5 rounded-full bg-[#f5f5f5] p-0.5">
				{BG_TABS.map((t) => (
					<button
						key={t.id}
						type="button"
						onClick={() => {
							setTab(t.id);
							if (t.id === "solid") applySolid(activeSolid);
							if (t.id === "image" && imageUrl) applyImage(imageUrl);
						}}
						className={`flex-1 rounded-full px-1.5 py-1 text-[10px] font-medium transition-colors ${
							tab === t.id
								? "bg-white text-foreground shadow-sm"
								: "text-muted-foreground hover:text-foreground"
						}`}
					>
						{t.label}
					</button>
				))}
			</div>

			{tab === "solid" && (
				<div className="space-y-3">
					<div className="flex items-center gap-1">
						<button
							type="button"
							onClick={() => handleBaseChange("#000000")}
							aria-label="#000000"
							className="flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-transform hover:scale-[1.04]"
							style={{ background: "#000000" }}
						>
							{activeSolid.toUpperCase() === "#000000" && (
								<Check className="size-3 text-white" />
							)}
						</button>
						<button
							type="button"
							onClick={() => handleBaseChange("#FFFFFF")}
							aria-label="#FFFFFF"
							className="flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-transform hover:scale-[1.04] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]"
							style={{ background: "#FFFFFF" }}
						>
							{activeSolid.toUpperCase() === "#FFFFFF" && (
								<Check className="size-3 text-black" />
							)}
						</button>

						<fieldset
							aria-label="Tone harmony"
							className="relative h-7 flex-1 cursor-pointer touch-none select-none rounded-[8px]"
						>
							<div className="flex h-full w-full gap-0 overflow-hidden rounded-[8px]">
								{currentStepTones.map((toneHex, idx) => {
									const isSelected =
										selectedTonePos === idx ||
										(selectedTonePos === null &&
											activeSolid.toUpperCase() === toneHex.toUpperCase() &&
											baseColor !== "#000000" &&
											baseColor !== "#FFFFFF");

									const [tr, tg, tb] = hexToRgb(toneHex);
									const isLight = tr * 0.299 + tg * 0.587 + tb * 0.114 > 150;

									return (
										<button
											key={toneHex}
											type="button"
											onClick={() => handleToneStepSelect(toneHex, idx)}
											aria-label={`Tone ${idx + 1}`}
											className="flex flex-1 items-center justify-center transition-[filter] hover:brightness-110"
											style={{ background: toneHex }}
										>
											{isSelected && (
												<Check
													className={`size-3 ${isLight ? "text-black" : "text-white"}`}
												/>
											)}
										</button>
									);
								})}
							</div>
						</fieldset>
					</div>

					<div className="flex items-center gap-2">
						<div className="relative flex-1">
							<span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
								#
							</span>
							<label htmlFor="base-color-hex" className="sr-only">
								Hex color
							</label>
							<input
								id="base-color-hex"
								type="text"
								value={inputHex}
								onChange={(e) => handleHexInputChange(e.target.value)}
								placeholder="000000"
								maxLength={6}
								spellCheck={false}
								aria-label="Hex color"
								className="h-8 w-full rounded-lg border border-border bg-white pl-7 pr-3 text-[11px] font-medium uppercase tracking-widest outline-none placeholder:text-muted-foreground/50 focus:border-foreground focus:ring-1 focus:ring-foreground"
							/>
						</div>

						<button
							type="button"
							onClick={() => colorInputRef.current?.click()}
							aria-label="Pick color"
							title="Pick color"
							className="relative isolate size-8 shrink-0 overflow-hidden rounded-[8px] bg-white p-1 transition-transform hover:scale-[1.04]"
						>
							<span
								className="block size-full scale-[1.35] rounded-full blur-[6px] saturate-[1.8] brightness-[1.08]"
								style={{
									background:
										"conic-gradient(from 0deg, #FF1A1A, #FF8C1A, #FFD60A, #30D158, #0A84FF, #BF5AF2, #FF1A1A)",
								}}
							/>
							<span className="pointer-events-none absolute inset-0 flex items-center justify-center">
								<span className="relative size-[11px]">
									<span className="absolute left-1/2 top-0 size-[5px] -translate-x-1/2 rounded-full bg-white" />
									<span className="absolute bottom-0 left-0 size-[5px] rounded-full bg-white" />
									<span className="absolute bottom-0 right-0 size-[5px] rounded-full bg-white" />
								</span>
							</span>
						</button>
						<input
							ref={colorInputRef}
							type="color"
							value={baseColor}
							onChange={(e) => handleBaseChange(e.target.value)}
							className="sr-only pointer-events-none absolute h-0 w-0 opacity-0"
							tabIndex={-1}
							aria-hidden="true"
						/>
					</div>
				</div>
			)}

			{tab === "gradient" && (
				<div className="space-y-3">
					<div className="grid grid-cols-7 gap-1.5">
						{GRADIENT_PRESETS.map((grad, i) => (
							<button
								key={grad}
								type="button"
								aria-label={`Gradient ${i + 1}`}
								className="aspect-square rounded-[8px] transition-transform hover:scale-105"
								style={{ background: grad }}
								onClick={() => applyGradient(grad)}
							/>
						))}
					</div>

					<CustomGradientEditor
						onCssChange={applyGradient}
						onStructuredChange={(g) =>
							onBaseBackgroundChange?.({ kind: "gradient", ...g })
						}
					/>
				</div>
			)}

			{tab === "image" && (
				<div className="space-y-2">
					<input
						ref={imageInputRef}
						type="file"
						accept="image/*"
						className="hidden"
						onChange={(e) => {
							const file = e.target.files?.[0];
							if (!file) return;
							const reader = new FileReader();
							reader.onload = (event) => {
								const url = event.target?.result as string;
								setImageUrl(url);
								applyImage(url);
							};
							reader.readAsDataURL(file);
							e.target.value = "";
						}}
					/>
					{imageUrl ? (
						<button
							type="button"
							onClick={() => imageInputRef.current?.click()}
							className="h-16 w-full overflow-hidden rounded-lg border border-border bg-cover bg-center"
							style={{ backgroundImage: `url(${imageUrl})` }}
							aria-label="Ganti background image"
						/>
					) : (
						<button
							type="button"
							onClick={() => imageInputRef.current?.click()}
							className="flex h-16 w-full items-center justify-center rounded-lg border border-dashed border-border text-[11px] text-muted-foreground hover:bg-muted/40"
						>
							Upload gambar
						</button>
					)}
				</div>
			)}

			{tab === "deco" && (
				<div className="rounded-lg border border-dashed border-border p-3 text-center text-[11px] text-muted-foreground">
					Aktifkan efek shader di bawah untuk menghias background.
				</div>
			)}

			{shader && onShaderChange && (
				<ShaderBackgroundInspector value={shader} onChange={onShaderChange} />
			)}
		</div>
	);
}
