import { ArrowCounterClockwise, ArrowRight } from "@phosphor-icons/react";
import { Button } from "@product-show/ui/components/button";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AspectRatioPicker } from "./editor/aspect-ratio-picker";
import type { AspectRatioType } from "./editor/templates-engine";

export function StudioHeaderUndoRedo({
	canUndo,
	canRedo,
	onUndo,
	onRedo,
}: {
	canUndo: boolean;
	canRedo: boolean;
	onUndo: () => void;
	onRedo: () => void;
}) {
	const [host, setHost] = useState<HTMLElement | null>(null);
	useLayoutEffect(() => {
		setHost(document.getElementById("studio-header-undo"));
	}, []);
	if (!host) return null;
	const buttonClass =
		"flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30";
	return createPortal(
		<>
			<button
				type="button"
				aria-label="Undo"
				title="Undo"
				disabled={!canUndo}
				onClick={onUndo}
				className={buttonClass}
			>
				<ArrowCounterClockwise className="size-4" />
			</button>
			<button
				type="button"
				aria-label="Redo"
				title="Redo"
				disabled={!canRedo}
				onClick={onRedo}
				className={buttonClass}
			>
				<ArrowCounterClockwise className="size-4 -scale-x-100" />
			</button>
		</>,
		host,
	);
}

export function StudioHeaderRight({
	value,
	onChange,
	onExport,
}: {
	value: AspectRatioType;
	onChange: (next: AspectRatioType) => void;
	onExport: () => void;
}) {
	const [host, setHost] = useState<HTMLElement | null>(null);
	useLayoutEffect(() => {
		setHost(document.getElementById("studio-header-right"));
	}, []);
	if (!host) return null;
	return createPortal(
		<div className="inline-flex overflow-hidden rounded-md shadow-sm">
			<AspectRatioPicker
				value={value}
				onChange={onChange}
				showCaret={false}
				className="shrink-0 h-9 rounded-none rounded-l-md border-0 bg-white px-4 text-[11px] font-medium text-primary outline-none transition-colors hover:bg-white focus-visible:ring-0"
			/>
			<Button
				size="default"
				onClick={onExport}
				className="shrink-0 h-9 rounded-none rounded-r-md border-0 bg-blue-600 px-4 text-[11px] font-medium text-white transition-colors hover:bg-blue-700 focus-visible:ring-0"
			>
				<span>Export</span>
				<ArrowRight className="size-4" data-icon="inline-end" />
			</Button>
		</div>,
		host,
	);
}
