import { Check } from "@phosphor-icons/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { BackgroundImageSection } from "../features/pexels";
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

type BgTab = (typeof BG_TABS)[number]["id"];

interface BackgroundTabsProps {
	onBackgroundChange?: (style: CSSProperties) => void;
	baseBackground?: BaseBackground;
	onBaseBackgroundChange?: (b: BaseBackground) => void;
	shader?: BackgroundShaderState;
	onShaderChange?: (s: BackgroundShaderState) => void;
}

export function BackgroundTabs({
	onBackgroundChange,
	baseBackground,
	onBaseBackgroundChange,
	shader,
	onShaderChange,
}: BackgroundTabsProps) {
	// Lazy-initialized from the PERSISTED value (see useEditorState's
	// baseBackground hydration) so the tab selector and solid-color state
	// agree with what's actually rendered after a refresh — this was
	// hardcoded to "solid"/"#000000" before, so a refreshed Image/Gradient
	// background rendered correctly but the panel silently showed "Solid".
	const [tab, setTab] = useState<BgTab>(() => baseBackground?.kind ?? "solid");
	const initialSolidColor =
		baseBackground?.kind === "solid" ? baseBackground.color : "#000000";
	const [baseColor, setBaseColor] = useState(initialSolidColor);
	const [selectedTonePos, setSelectedTonePos] = useState<number | null>(null);
	const [activeSolid, setActiveSolid] = useState(initialSolidColor);
	const [inputHex, setInputHex] = useState(initialSolidColor.replace("#", ""));

	// `baseBackground` hydrates from LocalStorage asynchronously (an effect
	// in useEditorState, one render tick after mount — SSR-safe) — so the
	// lazy `useState` initializers above only capture the pre-hydration
	// default. Re-sync once the real persisted value actually arrives, or a
	// refreshed Image/Gradient background renders correctly on canvas while
	// this panel silently keeps showing the "Solid" tab. Re-fires on every
	// later baseBackground change too (all of them originate from THIS
	// component's own edits, via onBaseBackgroundChange), which just
	// re-applies the same values — harmless, not a loop.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only baseBackground should retrigger this resync
	useEffect(() => {
		if (!baseBackground) return;
		setTab(baseBackground.kind);
		if (baseBackground.kind === "solid") {
			setBaseColor(baseBackground.color);
			setActiveSolid(baseBackground.color);
			setInputHex(baseBackground.color.replace("#", ""));
		}
	}, [baseBackground]);

	const colorInputRef = useRef<HTMLInputElement>(null);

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

			{tab === "image" && <BackgroundImageSection onImageChange={applyImage} />}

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
