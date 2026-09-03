export function CustomImageNode({
	src,
	size,
}: {
	src?: string;
	size: "header" | "footer" | "card";
}) {
	if (!src) return null;
	return (
		<img
			src={src}
			alt=""
			className={
				size === "card"
					? "max-h-8 max-w-[72px] object-contain drop-shadow-md"
					: "h-8 max-w-[140px] object-contain drop-shadow-md"
			}
		/>
	);
}
