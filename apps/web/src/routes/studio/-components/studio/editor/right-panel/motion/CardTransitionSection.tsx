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
	XFADE_PRESETS_SEC,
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
	// Highlight the preset the user actually STORED (config.preset), not a
	// re-inferred match: presets sharing an easing (Quick Cut/Snappy) with a
	// non-matching duration would otherwise resolve to the same chip and
	// clicks on the sibling would look dead. Fallback = easing-only match
	// for configs saved before preset ids existed.
	const activePresetId = (() => {
		const stored = config?.preset
			? CARD_TRANSITION_PRESETS.find((p) => p.id === config.preset)
			: undefined;
		if (stored && stored.easing === (config?.easing ?? stored.easing))
			return stored.id;
		const easing = config?.easing;
		if (!easing) return undefined;
		const sameEasing = CARD_TRANSITION_PRESETS.filter(
			(p) => p.easing === easing,
		);
		return (
			sameEasing.find(
				(p) =>
					Math.abs(p.xfadeSecs - (config?.xfadeSecs ?? p.xfadeSecs)) < 0.001,
			)?.id ?? sameEasing[0]?.id
		);
	})();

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

	// Duration options = the timeline Transisi scale, capped at the current
	// timeline capacity; an explicit off-list value (clamped preset) is
	// inserted so the active choice is always visible.
	const durationOptions = (() => {
		const options = XFADE_PRESETS_SEC.filter((s) => s <= maxFadeSecs + 0.001);
		const current = config?.xfadeSecs;
		if (current != null && !options.includes(current as never)) {
			options.push(current as (typeof XFADE_PRESETS_SEC)[number]);
			options.sort((a, b) => a - b);
		}
		return options as number[];
	})();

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
				<div className="flex flex-wrap gap-1">
					{durationOptions.map((sec) => {
						const active =
							config?.xfadeSecs != null &&
							Math.abs(config.xfadeSecs - sec) < 0.001;
						return (
							<button
								key={sec}
								type="button"
								aria-pressed={active}
								onClick={() => applyDuration(sec)}
								className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
									active
										? "bg-foreground text-background font-semibold"
										: "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
								}`}
							>
								{`${parseFloat(sec.toFixed(2))}s`}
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
