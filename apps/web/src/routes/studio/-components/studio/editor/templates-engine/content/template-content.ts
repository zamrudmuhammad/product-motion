export type TemplateContentField = "title" | "brand" | "cta";

export type TemplateContentOrigin = "template-placeholder" | "user";

export type TemplateContentOrigins = Partial<
	Record<TemplateContentField, TemplateContentOrigin>
>;

export interface ResolveTemplateContentOptions {
	value?: string;
	origin?: TemplateContentOrigin;
	templateDefault?: string;
	fallback: string;
}

/**
 * Resolve a content field without turning a template placeholder into global
 * project content. User-authored text always wins; otherwise the active
 * template's declared default is preferred over the shared fallback value.
 */
export function resolveTemplateContent({
	value,
	origin,
	templateDefault,
	fallback,
}: ResolveTemplateContentOptions): string {
	// An empty string is still an intentional user edit (for example, clearing
	// a CTA). Do not fall back to the template placeholder in that case.
	if (origin === "user" && value !== undefined) return value;
	return templateDefault ?? value ?? fallback;
}

export function markTemplateContentEdited(
	origins: TemplateContentOrigins | undefined,
	field: TemplateContentField,
): TemplateContentOrigins {
	return { ...origins, [field]: "user" };
}
