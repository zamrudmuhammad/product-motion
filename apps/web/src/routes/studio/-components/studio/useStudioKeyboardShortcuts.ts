import { useEffect, useRef } from "react";
import type { StudioTabId } from "./common/StudioSidebar";

export function useStudioKeyboardShortcuts({
	undo,
	redo,
	displayTab,
	onTogglePlay,
}: {
	undo: () => void;
	redo: () => void;
	displayTab: StudioTabId;
	onTogglePlay: () => void;
}) {
	const undoRef = useRef(undo);
	const redoRef = useRef(redo);
	const displayTabRef = useRef(displayTab);
	const onTogglePlayRef = useRef(onTogglePlay);
	// biome-ignore lint/correctness/useExhaustiveDependencies: undo/redo/onTogglePlay only use refs and stable setters, so displayTab is the only value that needs to be mirrored.
	useEffect(() => {
		undoRef.current = undo;
		redoRef.current = redo;
		onTogglePlayRef.current = onTogglePlay;
		displayTabRef.current = displayTab;
	}, [displayTab]);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement | null;
			const typing =
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.tagName === "SELECT" ||
					target.isContentEditable ||
					Boolean(
						target.closest('input, textarea, select, [contenteditable="true"]'),
					));
			if (typing) return;
			if (
				(event.key === " " || event.code === "Space") &&
				!event.metaKey &&
				!event.ctrlKey &&
				!event.altKey
			) {
				if (event.repeat || displayTabRef.current !== "editor") return;
				event.preventDefault();
				event.stopPropagation();
				for (const el of document.querySelectorAll(
					'[data-slot="dropdown-menu-trigger"][data-state="open"]',
				) as NodeListOf<HTMLElement>) {
					el.click();
				}
				onTogglePlayRef.current();
				return;
			}
			if (!(event.metaKey || event.ctrlKey)) return;
			if (event.key === "z" && !event.shiftKey) {
				event.preventDefault();
				undoRef.current();
				return;
			}
			if ((event.key === "z" && event.shiftKey) || event.key === "y") {
				event.preventDefault();
				redoRef.current();
			}
		};
		window.addEventListener("keydown", onKey, true);
		return () => window.removeEventListener("keydown", onKey, true);
	}, []);
}
