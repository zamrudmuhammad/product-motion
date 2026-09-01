import { Layout, VideoCamera } from "@phosphor-icons/react";
import { AccordionSection } from "../common/AccordionSection";
import { TEMPLATE_LIST } from "./templates-engine/registry";
import type { TemplateCategory } from "./templates-engine/types";

const TEMPLATE_CATEGORIES: { id: TemplateCategory; label: string }[] = [
	{ id: "all", label: "All" },
	{ id: "ecommerce", label: "E-Comm" },
	{ id: "fashion", label: "Fashion" },
	{ id: "social", label: "Reels" },
	{ id: "minimal", label: "Minimal" },
	{ id: "cinematic", label: "Cinema" },
];

function TemplateCard({
	title,
	active = false,
	onClick,
}: {
	title: string;
	active?: boolean;
	onClick?: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="group flex flex-col items-center gap-1.5 text-center focus:outline-none"
		>
			<div
				className={`flex aspect-[4/3] w-full items-center justify-center rounded-lg transition-colors ${
					active
						? "bg-primary/10 text-primary ring-2 ring-primary"
						: "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
				}`}
			>
				<VideoCamera className="size-5" />
			</div>
			<p
				className={`w-full truncate text-[10px] font-medium leading-tight ${
					active
						? "text-foreground font-semibold"
						: "text-muted-foreground group-hover:text-foreground"
				}`}
				title={title}
			>
				{title}
			</p>
		</button>
	);
}

export interface TemplateGridProps {
	selectedTemplateId: string;
	selectedCategory: TemplateCategory;
	onSelectTemplate: (templateId: string) => void;
	onCategoryChange: (category: TemplateCategory) => void;
}

export function TemplateGrid({
	selectedTemplateId,
	selectedCategory,
	onSelectTemplate,
	onCategoryChange,
}: TemplateGridProps) {
	const filteredTemplates =
		selectedCategory === "all"
			? TEMPLATE_LIST
			: TEMPLATE_LIST.filter(
					(template) => template.category === selectedCategory,
				);

	return (
		<div className="overflow-hidden rounded-lg bg-[#d4d4d4]">
			<AccordionSection
				title={`Templates (${filteredTemplates.length})`}
				icon={<Layout className="size-4" />}
				defaultOpen
			>
				<div className="mb-2.5 flex items-center gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
					{TEMPLATE_CATEGORIES.map((category) => (
						<button
							key={category.id}
							type="button"
							onClick={() => onCategoryChange(category.id)}
							className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
								selectedCategory === category.id
									? "bg-foreground text-background font-semibold"
									: "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
							}`}
						>
							{category.label}
						</button>
					))}
				</div>
				<div className="grid grid-cols-3 gap-2">
					{filteredTemplates.map((template) => (
						<TemplateCard
							key={template.id}
							title={template.name}
							active={selectedTemplateId === template.id}
							onClick={() => onSelectTemplate(template.id)}
						/>
					))}
				</div>
			</AccordionSection>
		</div>
	);
}
