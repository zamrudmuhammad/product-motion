import { type RefObject, useEffect } from "react";

export function useScrollGutter(
	contentRef: RefObject<HTMLDivElement | null>,
	innerRef: RefObject<HTMLDivElement | null>,
	gutterRef: RefObject<HTMLDivElement | null>,
	spacerRef: RefObject<HTMLDivElement | null>,
) {
	useEffect(() => {
		const content = contentRef.current;
		const inner = innerRef.current;
		const gutter = gutterRef.current;
		const spacer = spacerRef.current;
		if (!content || !inner || !gutter || !spacer) return;

		let syncing = false;
		const updateSpacer = () => {
			spacer.style.height = `${content.scrollHeight}px`;
		};
		const onContentScroll = () => {
			if (syncing) return;
			syncing = true;
			gutter.scrollTop = content.scrollTop;
			syncing = false;
		};
		const onGutterScroll = () => {
			if (syncing) return;
			syncing = true;
			content.scrollTop = gutter.scrollTop;
			syncing = false;
		};

		updateSpacer();
		const ro = new ResizeObserver(updateSpacer);
		ro.observe(content);
		ro.observe(inner);
		content.addEventListener("scroll", onContentScroll, { passive: true });
		gutter.addEventListener("scroll", onGutterScroll, { passive: true });
		return () => {
			ro.disconnect();
			content.removeEventListener("scroll", onContentScroll);
			gutter.removeEventListener("scroll", onGutterScroll);
		};
	}, [contentRef, gutterRef, innerRef, spacerRef]);
}
