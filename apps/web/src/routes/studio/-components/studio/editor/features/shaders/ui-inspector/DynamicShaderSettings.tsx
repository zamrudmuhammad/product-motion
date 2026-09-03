import { Suspense } from "react";
import { SHADER_REGISTRY } from "../registry/registry";
import type { BackgroundShaderState } from "../types";

interface Props {
	shader: BackgroundShaderState;
	onChange: (next: BackgroundShaderState) => void;
}

export function DynamicShaderSettings({ shader, onChange }: Props) {
	const mod =
		SHADER_REGISTRY[shader.activeShaderId] ?? SHADER_REGISTRY["fluted-glass"];
	if (!mod) return null;

	const Settings = mod.Settings;
	const current =
		(shader.params[shader.activeShaderId] as Record<string, unknown>) ??
		mod.defaultParams;

	const handleChange = (patch: Record<string, unknown>) => {
		onChange({
			...shader,
			params: {
				...shader.params,
				[shader.activeShaderId]: { ...current, ...patch },
			},
		});
	};

	return (
		<Suspense
			fallback={<div className="h-20 animate-pulse rounded-lg bg-muted/40" />}
		>
			<Settings value={current} onChange={handleChange} />
		</Suspense>
	);
}
