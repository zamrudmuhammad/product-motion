import { CaretRight } from "@phosphor-icons/react";
import { useState } from "react";

export function AccordionSection({
	title,
	icon,
	children,
	footer,
	defaultOpen = false,
	open,
	onOpenChange,
	wrapperClassName = "rounded-lg",
	contentClassName,
	headerClassName,
	collapsible = true,
	rightElement,
}: {
	title: React.ReactNode;
	icon?: React.ReactNode;
	children: React.ReactNode;
	footer?: React.ReactNode;
	defaultOpen?: boolean;
	/** Controlled open state — when provided, `onOpenChange` is required. */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	wrapperClassName?: string;
	contentClassName?: string;
	headerClassName?: string;
	collapsible?: boolean;
	rightElement?: React.ReactNode;
}) {
	const [internalOpen, setInternalOpen] = useState(defaultOpen);
	const controlled = open !== undefined;
	const openState = controlled ? open : internalOpen;
	const isOpen = !collapsible || openState;

	const toggle = () => {
		const next = !openState;
		if (!controlled) setInternalOpen(next);
		onOpenChange?.(next);
	};

	const headerContent = (
		<>
			<span className="flex items-center gap-2">
				{icon}
				{title}
			</span>
			<span className="flex items-center gap-2">
				{rightElement}
				{collapsible && (
					<CaretRight
						className={`size-3.5 text-muted-foreground transition-transform ${
							isOpen ? "rotate-90" : ""
						}`}
					/>
				)}
			</span>
		</>
	);

	const headerClass = `flex w-full items-center justify-between rounded-t-lg p-3 text-[13px] font-medium ${
		headerClassName ?? "bg-white"
	}`;

	return (
		<div className={`overflow-hidden ${wrapperClassName}`}>
			<div className="properties-accordion-frame rounded-lg bg-[#e8e8e8]">
				{collapsible ? (
					<button
						type="button"
						onClick={toggle}
						className={`${headerClass} transition-colors hover:text-foreground`}
					>
						{headerContent}
					</button>
				) : (
					<div className={`${headerClass} text-foreground`}>
						{headerContent}
					</div>
				)}
				{isOpen && (
					<div
						className={`rounded-b-lg bg-white pb-3 pt-0 text-[11px] ${contentClassName ?? "px-3"}`}
					>
						{children}
					</div>
				)}
				{footer}
			</div>
		</div>
	);
}
