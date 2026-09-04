import { createServerFn } from "@tanstack/react-start";
import type { PexelsSearchInput, PexelsSearchResponse } from "../types";
import { getPexelsApiKey } from "./pexels-server";

const PEXELS_API_BASE = "https://api.pexels.com/v1";
const DEFAULT_PER_PAGE = 21;
const MAX_PER_PAGE = 80;

function getKeyOrThrow(): string {
	const key = getPexelsApiKey();
	if (!key) {
		throw new Error("PEXELS_API_KEY missing");
	}
	return key;
}

async function pexelsFetch(path: string): Promise<PexelsSearchResponse> {
	const res = await fetch(`${PEXELS_API_BASE}${path}`, {
		headers: { Authorization: getKeyOrThrow() },
	});
	if (!res.ok) {
		if (res.status === 401) {
			throw new Error("Pexels API key invalid (401)");
		}
		if (res.status === 429) {
			throw new Error("Pexels rate limit exceeded (429)");
		}
		throw new Error(`Pexels request failed (${res.status})`);
	}
	return (await res.json()) as PexelsSearchResponse;
}

function normalizePaging(input: PexelsSearchInput): {
	query: string;
	page: number;
	per_page: number;
} {
	const page = Math.max(1, Math.floor(input.page ?? 1));
	const per_page = Math.min(
		MAX_PER_PAGE,
		Math.max(1, Math.floor(input.per_page ?? DEFAULT_PER_PAGE)),
	);
	return { query: input.query?.trim() ?? "", page, per_page };
}

export const searchPexelsPhotos = createServerFn({ method: "GET" })
	.validator((data: unknown): PexelsSearchInput => {
		const d = (data ?? {}) as Partial<PexelsSearchInput>;
		return {
			query: typeof d.query === "string" ? d.query : undefined,
			page: typeof d.page === "number" ? d.page : undefined,
			per_page: typeof d.per_page === "number" ? d.per_page : undefined,
		};
	})
	.handler(async ({ data }): Promise<PexelsSearchResponse> => {
		const { query, page, per_page } = normalizePaging(data);
		const params = new URLSearchParams({
			page: String(page),
			per_page: String(per_page),
			orientation: "portrait",
		});
		const path = query
			? `/search?query=${encodeURIComponent(query)}&${params.toString()}`
			: `/curated?${params.toString()}`;
		return pexelsFetch(path);
	});
