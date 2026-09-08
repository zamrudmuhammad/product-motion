import type { Icon } from "@phosphor-icons/react";
import {
	FilmSlate,
	Lightning,
	Scissors,
	SunHorizon,
	WaveSine,
	WaveTriangle,
} from "@phosphor-icons/react";
import type {
	ProductItemData,
	TemplateElementLayout,
} from "../../templates-engine";
import {
	CARD_TRANSITION_PRESETS,
	maxEffectiveXfadeSec,
	resolveActiveCardPresetId,
} from "../../templates-engine";

/** Preset character at a glance — one icon per transition preset. */
const PRESET_ICONS: Record<string, Icon> = {
	"quick-cut": Scissors,
	snappy: Lightning,
	smooth: WaveSine,
	bouncy: WaveTriangle,
	"slow-fade": SunHorizon,
	cinematic: FilmSlate,
};

/**
 * Three curated speeds instead of a five-chip 0.8–2s scale (real users
 * couldn't tell 1s from 1.2s apart) — each pairs a duration with an icon
 * and a one-line hint of what it feels like.
 */
const DURATION_PRESETS: {
	id: string;
	label: string;
	sec: number;
	hint: string;
	icon: Icon;
}[] = [
	{
		id: "fast",
		label: "Cepat",
		sec: 0.8,
		hint: "Tegas & cepat",
		icon: Lightning,
	},
	{
		id: "moderate",
		label: "Sedang",
		sec: 1.4,
		hint: "Seimbang, nyaman dilihat",
		icon: WaveSine,
	},
	{
		id: "slow",
		label: "Lambat",
		sec: 2,
		hint: "Halus & santai",
		icon: SunHorizon,
	},
];

/**
 * Fase 1 (Motion panel) — two chip rows, both speaking the timeline's
 * language: presets pair a duration with its easing character, and the
 * Duration row offers the same 0.2–2s scale as the timeline Transisi menu
 * (slider removed — discrete chips keep panel == timeline == render).
 * Per-product timing in the timeline still overrides the project default.
 */
export function CardTransitionSection({
	layoutConfig,
	products,
	durationSec,
	onUpdateLayout,
}: {
	layoutConfig?: TemplateElementLayout;
	products?: ProductItemData[];
	durationSec?: number;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	// A preset may never write more than the current timeline can fit —
	// that is what keeps panel value == rendered value (WYSIWYG).
	const maxFadeSecs = products?.length
		? maxEffectiveXfadeSec(products, durationSec ?? 6)
		: Number.POSITIVE_INFINITY;
	const config = layoutConfig?.cardTransition;
	const activePresetId = resolveActiveCardPresetId(config);

	const applyPreset = (id: string) => {
		const target = CARD_TRANSITION_PRESETS.find((p) => p.id === id);
		if (!target) return;
		onUpdateLayout({
			cardTransition: {
				...config,
				preset: id,
				easing: target.easing,
				// A preset adopts its duration ONLY as a first pick — a user-set
				// duration is never reset by switching presets.
				xfadeSecs: config?.xfadeSecs ?? Math.min(target.xfadeSecs, maxFadeSecs),
			},
		});
	};

	const applyDuration = (next: number) => {
		// Duration is an independent knob — the preset (character) stays.
		onUpdateLayout({
			cardTransition: { ...config, xfadeSecs: next },
		});
	};

	return (
		<div className="space-y-3">
			<div>
				<p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
					Transition preset
				</p>
				<div className="grid grid-cols-3 gap-1.5">
					{CARD_TRANSITION_PRESETS.map((option) => {
						// WYSIWYG: show the duration a click would actually write
						// (clamped to the current timeline capacity), not the raw
						// preset definition.
						const writtenSecs = Math.min(option.xfadeSecs, maxFadeSecs);
						const secsLabel = `${parseFloat(writtenSecs.toFixed(2))}s`;
						const Icon = PRESET_ICONS[option.id];
						const active = activePresetId === option.id;
						return (
							<button
								key={option.id}
								type="button"
								aria-pressed={active}
								onClick={() => applyPreset(option.id)}
								className={`flex aspect-[5/4] flex-col items-center justify-center gap-1 rounded-lg px-1 transition-colors ${
									active
										? "bg-foreground text-background"
										: "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
								}`}
							>
								{Icon ? (
									<Icon
										className="size-4 shrink-0"
										weight={active ? "fill" : "regular"}
									/>
								) : null}
								<span className="text-[9px] leading-none font-medium">
									{option.label}
								</span>
								<span className="text-[8px] leading-none opacity-70">
									{secsLabel}
								</span>
							</button>
						);
					})}
					{!activePresetId && (
						<span
							aria-current="true"
							className="col-span-3 rounded-lg bg-muted/70 py-1 text-center text-[9px] font-medium text-muted-foreground"
						>
							Default
						</span>
					)}
				</div>
			</div>

			<div>
				<p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
					Duration
				</p>
				<div className="flex gap-1.5">
					{DURATION_PRESETS.map((option) => {
						// WYSIWYG: show/write the duration clamped to what the
						// current timeline can actually fit, same as the
						// Transition preset chips above.
						const writtenSecs = Math.min(option.sec, maxFadeSecs);
						const active =
							config?.xfadeSecs != null &&
							Math.abs(config.xfadeSecs - writtenSecs) < 0.05;
						return (
							<button
								key={option.id}
								type="button"
								aria-pressed={active}
								title={option.hint}
								onClick={() => applyDuration(writtenSecs)}
								className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-1 py-1.5 transition-colors ${
									active
										? "bg-foreground text-background"
										: "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
								}`}
							>
								<option.icon
									className="size-3.5 shrink-0"
									weight={active ? "fill" : "regular"}
								/>
								<span className="text-[10px] font-medium">{option.label}</span>
							</button>
						);
					})}
				</div>
			</div>

			<p className="text-[10px] leading-4 text-muted-foreground">
				This is the project default. Per-product timing set in the timeline
				still overrides it.
			</p>
		</div>
	);
}
