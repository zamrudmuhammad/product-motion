import {
	Flame,
	Lightning,
	Percent,
	Sparkle,
	Star,
	Tag,
} from "@phosphor-icons/react";
import type { BadgeIcon } from "../types";

export function BadgeIconMark({
	id,
	className = "size-3.5",
}: {
	id: BadgeIcon;
	className?: string;
}) {
	if (id === "none") return null;
	const Icon =
		id === "flame"
			? Flame
			: id === "sparkle"
				? Sparkle
				: id === "tag"
					? Tag
					: id === "star"
						? Star
						: id === "lightning"
							? Lightning
							: Percent;
	return <Icon className={className} weight="fill" />;
}
