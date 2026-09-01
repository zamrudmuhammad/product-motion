import { Gear } from "@phosphor-icons/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
	CopyItemId,
	TemplateElementLayout,
} from "../templates-engine/types";
import { CopyStyleForm } from "./CopyStyleForm";

const POPOVER_WIDTH = 256;

export function CopyStylePopover({
	itemId,
	layoutConfig,
	onUpdateLayout,
	anchor,
	onClose,
	preferRight = false,
	panel = false,
}: {
	itemId: CopyItemId;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
	anchor?: HTMLElement | null;
	onClose?: () => void;
	preferRight?: boolean;
	panel?: boolean;
}) {
	const panelRef = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		const el = panelRef.current;
		if (panel || !el || !anchor) return;
		const rect = anchor.getBoundingClientRect();
		const height = el.offsetHeight;
		const top = Math.max(
			8,
			Math.min(rect.top, window.innerHeight - height - 8),
		);
		const left = preferRight
			? Math.min(rect.right + 10, window.innerWidth - POPOVER_WIDTH - 8)
			: rect.left - POPOVER_WIDTH - 10;
		el.style.top = `${top}px`;
		el.style.left = `${Math.max(8, left)}px`;
	}, [anchor, panel, preferRight]);

	useEffect(() => {
		if (panel || !anchor || !onClose) return;
		const onPointer = (event: PointerEvent) => {
			const target = event.target as Node;
			if (panelRef.current?.contains(target) || anchor.contains(target)) return;
			onClose();
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		document.addEventListener("pointerdown", onPointer);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onPointer);
			document.removeEventListener("keydown", onKey);
		};
	}, [anchor, onClose, panel]);

	const [host, setHost] = useState<HTMLElement | null>(null);
	useLayoutEffect(() => {
		setHost(document.body);
	}, []);

	const content = (
		<div
			ref={panelRef}
			role="none"
			onPointerDown={(event) => event.stopPropagation()}
			onClick={(event) => event.stopPropagation()}
			onKeyDown={(event) => event.stopPropagation()}
			className={`${panel ? "" : "fixed z-50 rounded-xl bg-white p-2 shadow-lg"}`}
			style={{ width: panel ? "100%" : POPOVER_WIDTH }}
		>
			<CopyStyleForm
				itemId={itemId}
				layoutConfig={layoutConfig}
				onUpdateLayout={onUpdateLayout}
			/>
		</div>
	);

	if (!host) return null;
	return panel ? content : createPortal(content, host);
}

export function CopyStyleTrigger({
	itemId,
	openId,
	onToggle,
	layoutConfig,
	onUpdateLayout,
}: {
	itemId: CopyItemId;
	openId: CopyItemId | null;
	onToggle: (id: CopyItemId) => void;
	layoutConfig: TemplateElementLayout;
	onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void;
}) {
	const buttonRef = useRef<HTMLButtonElement>(null);

	return (
		<>
			<button
				ref={buttonRef}
				type="button"
				onPointerDown={(e) => e.stopPropagation()}
				onClick={(event) => {
					event.stopPropagation();
					onToggle(itemId);
				}}
				className={`inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground/70 transition-colors hover:bg-black/5 hover:text-foreground ${
					openId === itemId ? "text-foreground" : ""
				}`}
				aria-label="Typography"
				title="Typography"
			>
				<Gear className="size-3.5" />
			</button>
			{openId === itemId && buttonRef.current && (
				<CopyStylePopover
					itemId={itemId}
					layoutConfig={layoutConfig}
					onUpdateLayout={onUpdateLayout}
					anchor={buttonRef.current}
					onClose={() => onToggle(itemId)}
					preferRight
				/>
			)}
		</>
	);
}
