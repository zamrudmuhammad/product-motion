import { NumberSlider } from "../../../common/NumberSlider";
import type { TemplateElementLayout } from "../../templates-engine";
import {
	CARD_TRANSITION_PRESETS,
	clampXfadeSec,
	resolveCardTransition,
} from "../../templates-engine";

const EASING_OPTIONS = [
	{ id: "ease-in-out", label: "Smooth" },
	{ id: "ease-out", label: "Ease Out" },
	{ id: "linear", label: "Linear" },
	{ id: "back", label: "Back" },
	{ id: "ease-in-out-quint", label: "Quint" },
];

/**
 * Fase 1 (Motion panel): tweak timing + easing of the EXISTING card
 * transition — geometry per template is never touched (see the motion plan).
 * The slider/select write the project-level DEFAULT; per-product
 * `transitionSec` overrides in the timeline still win.
 */
export function CardTransitionSection({
	layoutConfig,
	onUpdateLayout,
}: {
	layoutConfig?: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const config = layoutConfig?.cardTransition;
	const resolved = resolveCardTransition(config);
	// Untouched projects resolve to the app default (0.4s) — that matches no
	// preset, so show NO active chip (honest) instead of a lying "Custom".
	const activePresetId = config
		? (CARD_TRANSITION_PRESETS.find(
				(candidate) =>
					candidate.xfadeSecs === resolved.xfadeSecs &&
					candidate.easing === (config.easing ?? "ease-in-out"),
			)?.id ?? "custom")
		: "none";

	const applyPreset = (id: string) => {
		const target = CARD_TRANSITION_PRESETS.find((p) => p.id === id);
		if (!target) return;
		onUpdateLayout({
			cardTransition: {
				...config,
				preset: id,
				xfadeSecs: target.xfadeSecs,
				easing: target.easing,
			},
		});
	};

	const applyManual = (xfadeSecs?: number, easing?: string) => {
		onUpdateLayout({
			cardTransition: {
				...config,
				preset: undefined,
				...(xfadeSecs !== undefined
					? { xfadeSecs: clampXfadeSec(xfadeSecs) }
					: {}),
				...(easing !== undefined ? { easing } : {}),
			},
		});
	};

	return (
		<div className="space-y-3">
			<div>
				<p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
					Transition preset
				</p>
				<div className="flex flex-wrap gap-1">
					{CARD_TRANSITION_PRESETS.map((option) => (
						<button
							key={option.id}
							type="button"
							aria-pressed={activePresetId === option.id}
							onClick={() => applyPreset(option.id)}
							className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
								activePresetId === option.id
									? "bg-white text-foreground shadow-xs"
									: "text-muted-foreground hover:text-foreground"
							}`}
						>
							{option.label}
						</button>
					))}
					{activePresetId === "custom" && (
						<span
							aria-current="true"
							className="rounded-md border border-dashed px-2 py-1 text-[10px] font-semibold text-foreground"
						>
							Custom
						</span>
					)}
					{activePresetId === "none" && (
						<span
							aria-current="true"
							className="rounded-md border border-dashed px-2 py-1 text-[10px] font-semibold text-muted-foreground"
						>
							Default
						</span>
					)}
				</div>
			</div>

			<NumberSlider
				label="Fade"
				value={resolved.xfadeSecs}
				min={0.15}
				max={2}
				step={0.05}
				format={(v) => `${v.toFixed(2)}s`}
				onChange={(next) => applyManual(next)}
			/>

			<div>
				<p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
					Easing
				</p>
				<div className="flex flex-wrap gap-1">
					{EASING_OPTIONS.map((option) => (
						<button
							key={option.id}
							type="button"
							aria-pressed={(config?.easing ?? "ease-in-out") === option.id}
							onClick={() => applyManual(undefined, option.id)}
							className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
								(config?.easing ?? "ease-in-out") === option.id
									? "bg-white text-foreground shadow-xs"
									: "text-muted-foreground hover:text-foreground"
							}`}
						>
							{option.label}
						</button>
					))}
				</div>
			</div>

			<p className="text-[10px] leading-4 text-muted-foreground">
				This is the project default. Per-product timing set in the timeline
				still overrides it.
			</p>
		</div>
	);
}
