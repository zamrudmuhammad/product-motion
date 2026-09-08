import { Stack } from "@phosphor-icons/react";

/**
 * Collapsed state of the unplaced-items tray — sits next to `PreviewToolbar`
 * (same row, same height) once the user closes the full `UnplacedItemsOverlay`
 * card, so it never overlaps the canvas artwork. Clicking it reopens that card
 * (see `useUnplacedItemsTray`). The small amber dot is the only warning-toned
 * accent — the badge itself stays neutral grey so it doesn't compete with the
 * toolbar's blue.
 */
export function UnplacedItemsBadge({
	count,
	onClick,
}: {
	count: number;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			data-studio-region=""
			onClick={onClick}
			aria-label={`${count} item masih tertahan, klik untuk lihat`}
			className="relative flex items-center justify-center rounded-md bg-neutral-300 text-foreground/70 transition-colors hover:bg-neutral-400"
			style={{ width: 44, height: 44 }}
		>
			<Stack style={{ width: 18, height: 18 }} weight="fill" />
			<span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-amber-500 ring-2 ring-background" />
		</button>
	);
}
