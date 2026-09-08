import type { ReactNode } from "react";

export function SegButton({
	active,
	onClick,
	children,
	className = "",
	label,
	title,
}: {
	active: boolean;
	onClick: () => void;
	children: ReactNode;
	className?: string;
	label?: string;
	title?: string;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={title ?? label}
			onClick={onClick}
			className={`inline-flex h-[22px] py-0 min-w-6 flex-1 items-center justify-center rounded-md text-[10px] font-semibold transition-colors ${
				active
					? "bg-white text-foreground shadow-xs"
					: "text-muted-foreground hover:text-foreground"
			} ${className}`}
		>
			{children}
		</button>
	);
}

export function PlaceBtn({
	active,
	onClick,
	label,
	children,
	disabled = false,
}: {
	active: boolean;
	onClick: () => void;
	label: string;
	children: ReactNode;
	disabled?: boolean;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={disabled ? "Posisi tidak berlaku di lebar penuh" : label}
			disabled={disabled}
			onClick={onClick}
			className={`inline-flex h-[22px] py-0 flex-1 items-center justify-center rounded-lg bg-[#E0F1FF] text-[#0A6CFF] ${
				active ? "outline outline-1 outline-[#0A6CFF]" : ""
			} ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
		>
			{children}
		</button>
	);
}
