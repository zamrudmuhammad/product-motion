import { useEffect, useState } from "react";
import type { TemplateElementLayout } from "../templates-engine";
import { unplacedItems } from "../templates-engine";

/**
 * Shared state for the unplaced-items tray split across two DOM locations —
 * the full card (`UnplacedItemsOverlay`, top of canvas) and the collapsed
 * badge (`UnplacedItemsBadge`, next to `PreviewToolbar`) — so dismissing one
 * and reopening the other stay in sync without either component owning the
 * other's position.
 */
export function useUnplacedItemsTray(layoutConfig?: TemplateElementLayout) {
	const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
	const items = layoutConfig ? unplacedItems(layoutConfig) : [];

	// Forget dismissed ids once they're no longer held (resolved), so if the
	// same custom item ever becomes unplaced again later, it notifies fresh.
	useEffect(() => {
		setDismissedIds((prev) => {
			const activeIds = new Set(items.map((item) => item.id));
			const next = new Set([...prev].filter((id) => activeIds.has(id)));
			return next.size === prev.size ? prev : next;
		});
	}, [items]);

	const collapsed =
		items.length > 0 && items.every((item) => dismissedIds.has(item.id));

	return {
		items,
		collapsed,
		dismiss: () => setDismissedIds(new Set(items.map((item) => item.id))),
		reopen: () => setDismissedIds(new Set()),
	};
}
