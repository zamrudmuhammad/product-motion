import { Sparkle } from "@phosphor-icons/react";
import { SHADER_LIST } from "../registry/registry";
import type { BackgroundShaderState } from "../types";
import { DynamicShaderSettings } from "./DynamicShaderSettings";

interface Props {
	value: BackgroundShaderState;
	onChange: (next: BackgroundShaderState) => void;
}

export function ShaderBackgroundInspector({ value, onChange }: Props) {
	const enabled = value.enabled;

	return (
		<div className="space-y-3 rounded-xl border border-border/50 bg-muted/20 p-2.5">
			<div className="flex items-center justify-between gap-2">
				<div className="flex items-center gap-1.5">
					<Sparkle className="size-3.5 text-foreground" />
					<span className="text-[11px] font-semibold text-foreground">
						Shader Effect
					</span>
				</div>
				<button
					type="button"
					role="switch"
					aria-checked={enabled}
					onClick={() => onChange({ ...value, enabled: !enabled })}
					className={`relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
						enabled ? "bg-foreground" : "bg-muted-foreground/30"
					}`}
				>
					<span
						className={`pointer-events-none inline-block size-3 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
							enabled ? "translate-x-3" : "translate-x-0"
						}`}
					/>
				</button>
			</div>

			{enabled && (
				<div className="space-y-3 border-t border-border/40 pt-2.5">
					<div className="flex items-center justify-between gap-2">
						<span className="shrink-0 text-[11px] font-medium text-foreground">
							Effect
						</span>
						<select
							value={value.activeShaderId}
							onChange={(e) =>
								onChange({ ...value, activeShaderId: e.target.value })
							}
							className="h-7 rounded-lg border border-border bg-white px-2.5 pr-7 text-[11px] font-medium text-foreground outline-none transition-colors hover:border-foreground/40 focus:border-foreground"
						>
							{SHADER_LIST.map((s) => (
								<option key={s.id} value={s.id}>
									{s.label}
								</option>
							))}
						</select>
					</div>

					<DynamicShaderSettings shader={value} onChange={onChange} />
				</div>
			)}
		</div>
	);
}
