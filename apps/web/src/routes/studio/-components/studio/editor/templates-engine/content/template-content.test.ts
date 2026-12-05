import assert from "node:assert/strict";
import test from "node:test";
import {
	markTemplateContentEdited,
	resolveTemplateContent,
} from "./template-content.ts";

test("template placeholder is used when content has not been user-edited", () => {
	assert.equal(
		resolveTemplateContent({
			value: "Headline",
			origin: undefined,
			templateDefault: "50%\nOFF",
			fallback: "Headline",
		}),
		"50%\nOFF",
	);
});

test("user-authored content wins over a template placeholder", () => {
	assert.equal(
		resolveTemplateContent({
			value: "Summer sale",
			origin: "user",
			templateDefault: "50%\nOFF",
			fallback: "Headline",
		}),
		"Summer sale",
	);
});

test("an intentionally cleared user value stays empty", () => {
	assert.equal(
		resolveTemplateContent({
			value: "",
			origin: "user",
			templateDefault: "50%\nOFF",
			fallback: "Headline",
		}),
		"",
	);
});

test("a placeholder origin resolves from the active template default", () => {
	assert.equal(
		resolveTemplateContent({
			value: "Headline",
			origin: "template-placeholder",
			templateDefault: "NEW COLLECTION",
			fallback: "Headline",
		}),
		"NEW COLLECTION",
	);
});

test("editing one field marks only that field as user-authored", () => {
	assert.deepEqual(
		markTemplateContentEdited(
			{ title: "template-placeholder", cta: "template-placeholder" },
			"title",
		),
		{ title: "user", cta: "template-placeholder" },
	);
});
