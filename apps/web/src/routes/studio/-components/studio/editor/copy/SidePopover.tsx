import {
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";

function placeFixedPanel(
	panel: HTMLElement,
	anchor: HTMLElement,
	preferRight: boolean,
) {
	const rect = anchor.getBoundingClientRect();
	const height = panel.offsetHeight;
	const width = panel.offsetWidth;
	const top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8));
	let left = preferRight ? rect.right + 10 : rect.left - width - 10;
	left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
	panel.style.top = `${top}px`;
	panel.style.left = `${left}px`;
	panel.style.right = "auto";
	panel.style.bottom = "auto";
	panel.style.margin = "0";
}

const usePortalHost = () => {
	const [host, setHost] = useState<HTMLElement | null>(null);
	useLayoutEffect(() => {
		setHost(document.body);
	}, []);
	return host;
};

export function SidePopover({
	anchor,
	onClose,
	children,
	preferRight = false,
}: {
	anchor: HTMLElement;
	onClose: () => void;
	children: ReactNode;
	preferRight?: boolean;
}) {
	const panelRef = useRef<HTMLDivElement>(null);
	const onCloseRef = useRef(onClose);
	useEffect(() => {
		onCloseRef.current = onClose;
	}, [onClose]);
	useLayoutEffect(() => {
		const panel = panelRef.current;
		if (!panel) return;
		const place = () => placeFixedPanel(panel, anchor, preferRight);
		place();
		const ro = new ResizeObserver(place);
		ro.observe(panel);
		return () => ro.disconnect();
	}, [anchor, preferRight]);
	useEffect(() => {
		const onPointer = (event: PointerEvent) => {
			const target = event.target as Node;
			if (anchor.contains(target) || panelRef.current?.contains(target)) return;
			onCloseRef.current();
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") onCloseRef.current();
		};
		document.addEventListener("pointerdown", onPointer);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onPointer);
			document.removeEventListener("keydown", onKey);
		};
	}, [anchor]);
	const host = usePortalHost();
	if (!host) return null;
	return createPortal(
		<dialog
			ref={panelRef as unknown as React.Ref<HTMLDialogElement>}
			open
			className="fixed z-[200] m-0 w-[230px] rounded-xl border border-border/60 bg-white p-2.5 shadow-lg select-text"
			aria-label="Item settings"
			onPointerDown={(event) => event.stopPropagation()}
			onClick={(event) => event.stopPropagation()}
			onKeyDown={(event) => event.stopPropagation()}
		>
			{children}
		</dialog>,
		host,
	);
}
