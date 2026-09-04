export interface PexelsPhotoSrc {
	original: string;
	large2x: string;
	large: string;
	medium: string;
	small: string;
	tiny: string;
}

export interface PexelsPhoto {
	id: number;
	width: number;
	height: number;
	url: string;
	photographer: string;
	photographer_url: string;
	photographer_id: number;
	avg_color: string;
	src: PexelsPhotoSrc;
	alt: string;
}

export interface PexelsSearchResponse {
	total_results: number;
	page: number;
	per_page: number;
	photos: PexelsPhoto[];
	next_page?: string;
	prev_page?: string;
}

export interface PexelsSearchInput {
	query?: string;
	page?: number;
	per_page?: number;
}

export const PEXELS_QUERY_TEMPLATES = [
	"Background",
	"Texture",
	"Gradient",
	"Studio",
	"Minimalist",
] as const;

export type PexelsQueryTemplate = (typeof PEXELS_QUERY_TEMPLATES)[number];

export interface PexelsPhotoMeta {
	id: number;
	photographer: string;
	photographer_url: string;
	pageUrl: string;
	alt: string;
}

export type PersistedBgImage =
	| { kind: "upload"; url: string }
	| { kind: "pexels"; url: string; photo: PexelsPhotoMeta };
