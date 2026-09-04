import { useEffect, useRef } from "react";

export function useDeselectOnOutsideClick({
	active,
	onDeselect,
}: {
	active: boolean;
	onDeselect: () => void;
}) {
	const activeRef = useRef(active);
	const onDeselectRef = useRef(onDeselect);
	useEffect(() => {
		activeRef.current = active;
		onDeselectRef.current = onDeselect;
	}, [active, onDeselect]);

	useEffect(() => {
		const onPointerDown = (event: PointerEvent) => {
			if (!activeRef.current) return;
			const target = event.target as HTMLElement | null;
			if (target?.closest("[data-canvas-root], [data-studio-region]")) return;
			onDeselectRef.current();
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, []);
}
